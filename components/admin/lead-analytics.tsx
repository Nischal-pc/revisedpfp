"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatWait } from "@/lib/sla";
import type { ChatQuality, Metrics as BaseMetrics } from "@/lib/metrics";
// The API adds chat quality on top of the lead metrics.
type Metrics = BaseMetrics & { chat?: ChatQuality };
import type { Progress, Targets } from "@/lib/targets";

const meta = "font-display text-[0.7rem] uppercase tracking-[0.16em] text-muted-foreground";
const RANGES = [7, 30, 90] as const;
const money = (cents: number) => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(cents / 100);

/** One thing a person should act on today, linking straight to the list that fixes it. */
function Attention({ n, label, hint, href }: { n: number; label: string; hint: string; href: string }) {
  return (
    <Link href={href} className={`group border border-l-4 bg-background p-4 transition-colors hover:bg-muted/50 ${n ? "border-l-primary border-border" : "border-l-success border-border"}`}>
      <p className={`font-display text-3xl font-bold tabular-nums ${n ? "text-primary" : "text-success"}`}>{n}</p>
      <p className="mt-1 text-sm font-semibold text-foreground">{label}</p>
      <p className="text-xs text-muted-foreground">{n ? hint : "All clear"}</p>
    </Link>
  );
}

export function SectionHead({ n, title, children }: { n: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-2 border-b border-border pb-2">
      <h2 className="flex items-baseline gap-3 font-display text-lg font-bold uppercase tracking-[0.06em] text-foreground">
        <span className="text-xs tracking-[0.16em] text-primary">{n}</span>
        {title}
      </h2>
      {children}
    </div>
  );
}

/** Tiny 12-week line. Gaps (null) are left as gaps, so a week with nothing to measure is not drawn as a drop to zero. */
function Spark({ values, label }: { values: (number | null)[]; label: string }) {
  const W = 96, H = 26, pad = 3;
  const nums = values.filter((v): v is number => v !== null);
  if (nums.length < 2) return null; // one point is not a trend
  const lo = Math.min(...nums), hi = Math.max(...nums), span = hi - lo || 1;
  const x = (i: number) => pad + (i / (values.length - 1)) * (W - pad * 2);
  const y = (v: number) => H - pad - ((v - lo) / span) * (H - pad * 2);
  const segs: string[] = [];
  let cur: string[] = [];
  values.forEach((v, i) => {
    if (v === null) { if (cur.length) segs.push(cur.join(" ")); cur = []; } else cur.push(`${x(i).toFixed(1)},${y(v).toFixed(1)}`);
  });
  if (cur.length) segs.push(cur.join(" "));
  const lastI = values.length - 1 - [...values].reverse().findIndex((v) => v !== null);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 h-7 w-full max-w-[7.5rem] text-muted-foreground" role="img" aria-label={`${label}: 12 weeks, from ${nums[0]} to ${nums[nums.length - 1]}`}>
      {segs.map((pts, i) => <polyline key={i} points={pts} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />)}
      <circle cx={x(lastI)} cy={y(values[lastI] as number)} r="2.5" className="fill-primary" />
    </svg>
  );
}

function Kpi({ label, value, sub, tone, trend }: { label: string; value: string; sub?: React.ReactNode; tone?: "bad" | "good"; trend?: (number | null)[] }) {
  return (
    <div className={`border border-border border-t-2 bg-background p-4 ${tone === "bad" ? "border-t-primary" : tone === "good" ? "border-t-success" : "border-t-foreground"}`}>
      <p className={meta}>{label}</p>
      <p className={`mt-2 font-display text-4xl font-bold tabular-nums leading-none ${tone === "bad" ? "text-primary" : tone === "good" ? "text-success" : "text-foreground"}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
      {trend && <Spark values={trend} label={label} />}
    </div>
  );
}

function Delta({ now, prev }: { now: number; prev: number }) {
  if (!prev && !now) return <>no requests yet</>;
  if (!prev) return <>new this period</>;
  const pct = Math.round(((now - prev) / prev) * 100);
  return <>{pct === 0 ? "same as" : `${pct > 0 ? "up" : "down"} ${Math.abs(pct)}% on`} previous period ({prev})</>;
}

/** Weekly bars (requests) with a line (chats). One y-scale each so neither flattens the other. */
function Trend({ series }: { series: Metrics["series"] }) {
  const W = 640, H = 200, pad = { l: 28, r: 8, t: 10, b: 24 };
  const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
  const maxL = Math.max(4, ...series.map((s) => s.leads));
  const maxC = Math.max(4, ...series.map((s) => s.chats));
  const bw = iw / series.length;
  const line = series.map((s, i) => `${pad.l + bw * i + bw / 2},${pad.t + ih - (s.chats / maxC) * ih}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Requests and chats per week, last 12 weeks">
      {[0, 0.5, 1].map((f) => (
        <g key={f}>
          <line x1={pad.l} x2={W - pad.r} y1={pad.t + ih * (1 - f)} y2={pad.t + ih * (1 - f)} className="stroke-border" strokeWidth="1" />
          <text x={pad.l - 4} y={pad.t + ih * (1 - f) + 3} textAnchor="end" className="fill-muted-foreground text-xs">{Math.round(maxL * f)}</text>
        </g>
      ))}
      {series.map((s, i) => {
        const h = (s.leads / maxL) * ih;
        return (
          <g key={s.weekStart}>
            <rect x={pad.l + bw * i + bw * 0.2} y={pad.t + ih - h} width={bw * 0.6} height={h} className={i === series.length - 1 ? "fill-primary" : "fill-muted-foreground/30"}><title>{`Week of ${s.weekStart}: ${s.leads} requests, ${s.chats} chats`}</title></rect>
            {i % 2 === 0 && <text x={pad.l + bw * i + bw / 2} y={H - 8} textAnchor="middle" className="fill-muted-foreground text-xs">{s.weekStart.slice(5)}</text>}
          </g>
        );
      })}
      <polyline points={line} fill="none" className="stroke-foreground" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

/** Requests by weekday and hour (local to each lead). Darker = more. Office hours are boxed so after-hours demand stands out. */
function Heatmap({ heat }: { heat: number[][] }) {
  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const hours = Array.from({ length: 17 }, (_, i) => i + 6); // 6am to 10pm
  const max = Math.max(1, ...heat.flat());
  const cw = 30, ch = 22, W = 40 + hours.length * cw, H = 20 + 7 * ch;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="When requests arrive, by weekday and hour">
      {hours.map((h, i) => (i % 2 === 0 ? <text key={h} x={40 + i * cw + cw / 2} y={12} textAnchor="middle" className="fill-muted-foreground text-xs">{h > 12 ? h - 12 : h}{h >= 12 ? "p" : "a"}</text> : null))}
      {DAYS.map((d, r) => (
        <g key={d}>
          <text x={34} y={20 + r * ch + ch / 2 + 4} textAnchor="end" className="fill-muted-foreground text-xs">{d}</text>
          {hours.map((h, i) => {
            const n = heat[r][h];
            return <rect key={h} x={40 + i * cw + 1} y={20 + r * ch + 1} width={cw - 2} height={ch - 2} className="fill-primary" fillOpacity={n ? 0.18 + 0.82 * (n / max) : 0.05}><title>{`${d} ${h}:00, ${n} request${n === 1 ? "" : "s"}`}</title></rect>;
          })}
        </g>
      ))}
      <rect x={40 + (8 - 6) * cw} y={20} width={9 * cw} height={5 * ch} fill="none" className="stroke-foreground" strokeWidth="1.5" />
    </svg>
  );
}

function Check({ ok, good, bad }: { ok: boolean; good: string; bad: string }) {
  return (
    <li className="flex items-start gap-2">
      <span aria-hidden className={`mt-0.5 font-bold ${ok ? "text-success" : "text-primary"}`}>{ok ? "✓" : "!"}</span>
      <span className={ok ? "text-muted-foreground" : "text-foreground"}>{ok ? good : bad}</span>
    </li>
  );
}

function Bars({ rows, empty }: { rows: { label: string; n: number; extra?: string }[]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  if (!rows.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="text-sm">
          <div className="flex justify-between gap-2"><span className="truncate">{r.label}</span><span className="tabular-nums text-muted-foreground">{r.n}{r.extra ? ` · ${r.extra}` : ""}</span></div>
          <div className="mt-1 h-1.5 bg-muted"><div className="h-1.5 bg-foreground/70" style={{ width: `${(r.n / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

type TargetData = { targets: Targets; elapsed: number; total: number; items: Progress[] };

/** This month against the owner's goals. The tick on each bar is where the month says you should be by today. */
function MonthlyTargets() {
  const [d, setD] = useState<TargetData | null>(null);
  const [editing, setEditing] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/targets", { credentials: "include" }).then((r) => (r.ok ? r.json() : Promise.reject())).then(setD).catch(() => setD(null));
  }, []);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setErr(null);
    const res = await fetch("/api/admin/targets", { method: "PUT", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ requests: f.get("requests"), booked: f.get("booked"), slaPct: f.get("slaPct") }) }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok) return setErr(data?.error ?? "Couldn't save. Try again.");
    setD(data);
    setEditing(false);
  }

  if (!d) return null;
  const tone = { ahead: "bg-success", "on-pace": "bg-foreground/70", behind: "bg-primary", "no-data": "bg-muted" } as const;
  const word = { ahead: "target reached", "on-pace": "on pace", behind: "behind pace", "no-data": "no data yet" } as const;
  const input = "mt-1 w-full rounded-sm border border-border bg-background px-2 py-1.5 text-sm";
  return (
    <div className="border border-border bg-background p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className={meta}>This month against your targets <span className="normal-case tracking-normal">(day {d.elapsed} of {d.total})</span></p>
        <button type="button" onClick={() => setEditing((v) => !v)} className="text-xs font-semibold underline underline-offset-2">{editing ? "Cancel" : "Set targets"}</button>
      </div>
      {editing ? (
        <form onSubmit={save} className="grid gap-3 sm:grid-cols-4">
          <label className="text-xs text-muted-foreground">Requests per month<input name="requests" inputMode="numeric" defaultValue={d.targets.requests} className={input} /></label>
          <label className="text-xs text-muted-foreground">Booked per month<input name="booked" inputMode="numeric" defaultValue={d.targets.booked} className={input} /></label>
          <label className="text-xs text-muted-foreground">Replied within 2h (%)<input name="slaPct" inputMode="numeric" defaultValue={d.targets.slaPct} className={input} /></label>
          <div className="flex items-end"><button className="min-h-9 w-full bg-secondary px-3 text-sm font-semibold text-secondary-foreground">Save</button></div>
          {err && <p className="text-xs text-primary sm:col-span-4">{err}</p>}
        </form>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-3">
          {d.items.map((p) => (
            <li key={p.label}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span>{p.label}</span>
                <span className="tabular-nums"><b>{p.actual === null ? "n/a" : `${p.actual}${p.unit}`}</b><span className="text-muted-foreground"> / {p.target}{p.unit}</span></span>
              </div>
              <div className="relative mt-1.5 h-2 bg-muted" role="progressbar" aria-valuenow={p.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${p.label}: ${word[p.status]}`}>
                <div className={`h-2 ${tone[p.status]}`} style={{ width: `${p.pct}%` }} />
                <span aria-hidden className="absolute -top-0.5 h-3 w-px bg-foreground" style={{ left: `${p.pacePct}%` }} />
              </div>
              <p className={`mt-1 text-xs ${p.status === "behind" ? "font-semibold text-primary" : "text-muted-foreground"}`}>{word[p.status]}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Booked rate by how fast the first reply came. The single chart that changes how a team works. */
function SpeedPays({ rows }: { rows: Metrics["speed"] }) {
  const W = 420, H = 190, pad = { l: 8, r: 8, t: 22, b: 40 };
  const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b, bw = iw / rows.length;
  // Scale to the data (with headroom) so a 35% vs 0% gap reads at a glance; labels carry the exact values.
  const top = Math.max(10, ...rows.map((r) => r.bookedPct ?? 0)) * 1.15;
  const first = rows.find((r) => r.bookedPct !== null), last = [...rows].reverse().find((r) => r.bookedPct !== null);
  const insight = first && last && first !== last && first.bookedPct! > last.bookedPct!
    ? `Leads answered ${first.label.toLowerCase()} book ${first.bookedPct}% of the time, against ${last.bookedPct}% when the reply comes ${last.label.toLowerCase()}.`
    : rows.some((r) => r.leads) ? "Keep recording first contact; the pattern shows once there are a few more leads in each group." : null;
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Booked rate by reply speed: ${rows.map((r) => `${r.label} ${r.bookedPct ?? "no data"}${r.bookedPct !== null ? "%" : ""}`).join(", ")}`}>
        <line x1={pad.l} x2={W - pad.r} y1={pad.t + ih} y2={pad.t + ih} className="stroke-border" />
        {rows.map((r, i) => {
          const h = r.bookedPct === null ? 0 : (r.bookedPct / top) * ih;
          const x = pad.l + bw * i + bw * 0.18, w = bw * 0.64;
          return (
            <g key={r.label}>
              <rect x={x} y={pad.t + ih - h} width={w} height={h} className={i === 0 ? "fill-success" : "fill-foreground/60"} />
              <text x={x + w / 2} y={pad.t + ih - h - 6} textAnchor="middle" className="fill-foreground text-sm font-semibold">{r.bookedPct === null ? "n/a" : `${r.bookedPct}%`}</text>
              <text x={x + w / 2} y={H - 22} textAnchor="middle" className="fill-muted-foreground text-xs">{r.label}</text>
              <text x={x + w / 2} y={H - 8} textAnchor="middle" className="fill-muted-foreground text-xs">{r.leads} lead{r.leads === 1 ? "" : "s"}</text>
            </g>
          );
        })}
      </svg>
      {insight && <p className="mt-2 text-sm text-foreground">{insight}</p>}
    </>
  );
}

/** What the open pipeline is worth, and how much of it is going cold. */
function Money({ m }: { m: Metrics }) {
  const mo = m.money;
  const known = mo.avgJobCents !== null;
  return (
    <div className="flex flex-col border border-border bg-background p-4">
      <p className={`${meta} mb-3`}>Your open pipeline</p>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-muted-foreground">Expected from open leads</p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums text-success">{mo.pipelineCents !== null ? money(mo.pipelineCents) : "n/a"}</p>
          <p className="mt-1 text-xs text-muted-foreground">{known && mo.winRatePct !== null ? `${mo.openCount} open × ${money(mo.avgJobCents!)} avg job × ${mo.winRatePct}% win rate` : `${mo.openCount} open leads`}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Of which going cold</p>
          <p className={`mt-1 font-display text-3xl font-bold tabular-nums ${mo.atRiskCount ? "text-primary" : "text-foreground"}`}>{mo.atRiskCents !== null ? money(mo.atRiskCents) : String(mo.atRiskCount)}</p>
          <p className="mt-1 text-xs text-muted-foreground">{mo.atRiskCount} lead{mo.atRiskCount === 1 ? "" : "s"} overdue, gone quiet or over a week old</p>
        </div>
      </div>
      {mo.openCount > 0 && (
        <div className="mt-5">
          <div className="flex h-3 w-full overflow-hidden bg-muted" role="img" aria-label={`${mo.openCount - mo.atRiskCount} open leads healthy, ${mo.atRiskCount} going cold`}>
            <div className="h-3 bg-success" style={{ width: `${((mo.openCount - mo.atRiskCount) / mo.openCount) * 100}%` }} />
            <div className="h-3 bg-primary" style={{ width: `${(mo.atRiskCount / mo.openCount) * 100}%` }} />
          </div>
          <div className="mt-1.5 flex justify-between text-xs text-muted-foreground">
            <span><span className="text-success">■</span> {mo.openCount - mo.atRiskCount} on track</span>
            <span><span className="text-primary">■</span> {mo.atRiskCount} going cold</span>
          </div>
        </div>
      )}
      {mo.atRiskCount > 0 && (
        <Link href="/portal/admin/leads?status=open" className="mt-4 inline-flex w-fit items-center gap-1 bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">Work the cold leads →</Link>
      )}
      {!known && <p className="mt-4 text-xs text-muted-foreground">Enter a job value on booked leads to see these in dollars. Until then this shows lead counts.</p>}
    </div>
  );
}

export function LeadAnalytics() {
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const [m, setM] = useState<Metrics | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    setFailed(false);
    fetch(`/api/admin/metrics?days=${days}`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => live && setM(d))
      .catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [days]);

  const funnelMax = Math.max(1, ...(m?.funnel.map((f) => f.n) ?? [1]));
  return (
    <section className="mb-10" >
      <SectionHead n="01" title="Lead performance">
        <div className="flex border border-border" role="group" aria-label="Period">
          {RANGES.map((r) => (
            <button key={r} type="button" aria-pressed={days === r} onClick={() => setDays(r)} className={`px-3 py-1.5 text-sm font-semibold ${days === r ? "bg-secondary text-secondary-foreground" : "bg-background hover:bg-muted"}`}>{r}d</button>
          ))}
        </div>
      </SectionHead>
      <p className="-mt-2 mb-4 text-sm text-muted-foreground">Requests from the chat, contact form and repair quotes, across every member.</p>
      {failed && <p className="border border-border bg-background p-4 text-sm text-primary">Couldn&apos;t load the numbers. Refresh to try again.</p>}
      {!m && !failed && <div className="h-40 animate-pulse border border-border bg-background" aria-busy />}
      {m && (
        <div className="space-y-4">
          <MonthlyTargets />
          <div>
            <p className={`${meta} mb-2`}>Needs attention now</p>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <Attention n={m.attention.overdue} label="Overdue" hint="Waiting 4+ office hours with no reply" href="/portal/admin/leads?status=new" />
              <Attention n={m.attention.unassigned} label="Unassigned" hint="Open leads with nobody on them" href="/portal/admin/leads?status=open&assigned=unassigned" />
              <Attention n={m.attention.urgentOpen} label="Urgent open" hint="Out-of-service systems not yet closed" href="/portal/admin/leads?status=open" />
              <Attention n={m.attention.stale} label="Gone quiet" hint="Contacted, untouched for 3+ days" href="/portal/admin/leads?status=contacted" />
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Money m={m} />
            <div className="border border-border bg-background p-4">
              <p className={`${meta} mb-2`}>Speed pays: booked rate by first reply</p>
              <SpeedPays rows={m.speed} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Kpi label="Requests" trend={m.series.map((w) => w.leads)} value={String(m.leads)} sub={<Delta now={m.leads} prev={m.leadsPrev} />} />
            <Kpi label="Booked" trend={m.series.map((w) => w.booked)} value={String(m.booked)} tone={m.booked ? "good" : undefined} sub={m.bookedRate === null ? "no requests yet" : `${m.bookedRate}% of requests`} />
            <Kpi label="Avg. time to first reply" trend={m.series.map((w) => w.avgReplyMin)} value={m.avgFirstContactMin === null ? "n/a" : formatWait(m.avgFirstContactMin)} sub="office hours only" />
            <Kpi label="Win rate" value={m.winRate === null ? "n/a" : `${m.winRate}%`} sub="booked of booked + closed" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Kpi label="Booked value" trend={m.series.map((w) => (w.valueCents ? w.valueCents / 100 : null))} value={m.valuedCount ? money(m.bookedValueCents) : "n/a"} tone={m.valuedCount ? "good" : undefined} sub={m.unvaluedBooked ? `${m.unvaluedBooked} booked lead${m.unvaluedBooked > 1 ? "s" : ""} have no value yet` : m.valuedCount ? `${m.valuedCount} booked job${m.valuedCount > 1 ? "s" : ""}` : "add a job value on booked leads"} />
            <Kpi label="Avg. job value" value={m.avgValueCents === null ? "n/a" : money(m.avgValueCents)} sub="booked leads with a value" />
            <Kpi label="Replied within 2h" trend={m.series.map((w) => w.slaPct)} value={m.slaPct === null ? "n/a" : `${m.slaPct}%`} tone={m.slaPct !== null && m.slaPct < 80 ? "bad" : undefined} sub={m.medianFirstContactMin === null ? "office hours" : `median ${formatWait(m.medianFirstContactMin)}, office hours`} />
            <Kpi label="Inspections due" value={String(m.renewals.d30)} sub={`next 30 days · ${m.renewals.d60} in 60`} />
          </div>
          <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
            <div className="border border-border bg-background p-4">
              <p className={meta}>Weekly: <span className="text-muted-foreground">■</span> requests (this week <span className="text-primary">■</span>) · <span className="text-foreground">━</span> chats</p>
              <Trend series={m.series} />
            </div>
            <div className="border border-border bg-background p-4">
              <p className={`${meta} mb-3`}>From chat to booking</p>
              <ol className="space-y-2">
                {m.funnel.map((f, i) => (
                  <li key={f.label} className="text-sm">
                    <div className="flex justify-between"><span>{f.label}</span><span className="tabular-nums text-muted-foreground">{f.n}</span></div>
                    <div className="mt-1 h-1.5 bg-muted"><div className={`h-1.5 ${i === m.funnel.length - 1 ? "bg-success" : "bg-foreground/70"}`} style={{ width: `${(f.n / funnelMax) * 100}%` }} /></div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="border border-border bg-background p-4">
              <p className={`${meta} mb-3`}>Coordinator workload</p>
              {m.workload.length ? (
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-xs text-muted-foreground"><th className="pb-1 font-normal">Who</th><th className="pb-1 text-right font-normal">Open</th><th className="pb-1 text-right font-normal">Booked</th><th className="pb-1 text-right font-normal">Avg reply</th></tr></thead>
                  <tbody>{m.workload.map((w) => (
                    <tr key={w.name} className="border-t border-border"><td className="py-1.5">{w.name}</td><td className="py-1.5 text-right tabular-nums">{w.open}</td><td className="py-1.5 text-right tabular-nums">{w.booked}</td><td className="py-1.5 text-right tabular-nums text-muted-foreground">{w.avgFirstReplyMin === null ? "n/a" : formatWait(w.avgFirstReplyMin)}</td></tr>
                  ))}</tbody>
                </table>
              ) : <p className="text-sm text-muted-foreground">No leads assigned yet. Attach coordinators to member companies on the Team page.</p>}
            </div>
            <div className="border border-border bg-background p-4">
              <p className={`${meta} mb-3`}>Where requests come from</p>
              <Bars rows={m.bySource} empty="No requests in this period." />
              <p className={`${meta} mb-3 mt-5`}>What people ask the chat about</p>
              <Bars rows={m.topics} empty="No tagged chat topics in this period." />
            </div>
            <div className="border border-border bg-background p-4">
              <p className={`${meta} mb-3`}>Requests by member company</p>
              <Bars rows={m.byMember.map((r) => ({ label: r.name, n: r.leads, extra: `${r.booked} booked` }))} empty="No requests in this period." />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Kpi label="After-hours requests" value={m.demand.afterHoursPct === null ? "n/a" : `${m.demand.afterHoursPct}%`} sub="nights and weekends, local time" />
            <Kpi label="Urgent requests" value={m.demand.urgentPct === null ? "n/a" : `${m.demand.urgentPct}%`} sub="out-of-service systems" />
            <Kpi label="Chats that become requests" value={m.demand.chatToRequestPct === null ? "n/a" : `${m.demand.chatToRequestPct}%`} sub="share of chats leaving details" />
            <Kpi label="Avg. chat length" value={m.demand.avgChatTurns === null ? "n/a" : String(m.demand.avgChatTurns)} sub="messages per chat" />
          </div>
          <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
            <div className="border border-border bg-background p-4">
              <p className={`${meta} mb-3`}>When requests arrive <span className="normal-case tracking-normal">(box = office hours)</span></p>
              <Heatmap heat={m.demand.heat} />
            </div>
            <div className="border border-border bg-background p-4">
              <p className={`${meta} mb-3`}>Open leads by age</p>
              <Bars rows={m.demand.pipeline} empty="Nothing open." />
              <p className="mt-3 text-xs text-muted-foreground">Anything over 7 days is a lead that may be lost.</p>
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="border border-border bg-background p-4">
              <p className={`${meta} mb-3`}>How customers found you</p>
              <Bars rows={m.channels.map((c) => ({ label: c.label, n: c.leads, extra: `${c.booked} booked${c.bookedPct !== null ? ` (${c.bookedPct}%)` : ""}` }))} empty="No requests in this period." />
              <p className="mt-3 text-xs text-muted-foreground">Recorded from the page a visitor first landed on. Earlier requests show as &quot;Not recorded&quot;.</p>
            </div>
            <div className="border border-border bg-background p-4">
              <p className={`${meta} mb-3`}>Why leads are lost</p>
              <Bars rows={m.lostReasons} empty="No closed leads in this period." />
              <p className="mt-3 text-xs text-muted-foreground">{m.lostCount ? "Pick a reason when you close a lead to see this fill in." : "Close a lead and pick a reason to start tracking this."}</p>
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-4">
            <div className="border border-border bg-background p-4"><p className={`${meta} mb-3`}>Services requested</p><Bars rows={m.demand.services} empty="No data yet." /></div>
            <div className="border border-border bg-background p-4"><p className={`${meta} mb-3`}>Top cities</p><Bars rows={m.demand.cities} empty="No data yet." /></div>
            <div className="border border-border bg-background p-4"><p className={`${meta} mb-3`}>Building types</p><Bars rows={m.demand.buildings} empty="No data yet." /></div>
            <div className="border border-border bg-background p-4"><p className={`${meta} mb-3`}>Pages that start chats</p><Bars rows={m.demand.pages} empty="No data yet." /></div>
          </div>
          {m.chat && (
            <div className="grid gap-4 lg:grid-cols-[1fr_1.6fr]">
              <div className="border border-border bg-background p-4">
                <p className={`${meta} mb-3`}>Chat assistant quality</p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className={`font-display text-3xl font-bold tabular-nums ${m.chat.helpfulPct !== null && m.chat.helpfulPct < 70 ? "text-primary" : "text-foreground"}`}>{m.chat.helpfulPct === null ? "n/a" : `${m.chat.helpfulPct}%`}</p>
                    <p className="text-xs text-muted-foreground">answers rated helpful{m.chat.rated ? ` (${m.chat.rated} rating${m.chat.rated === 1 ? "" : "s"})` : ""}</p>
                  </div>
                  <div>
                    <p className={`font-display text-3xl font-bold tabular-nums ${m.chat.unansweredChats ? "text-primary" : "text-foreground"}`}>{m.chat.unansweredChats}</p>
                    <p className="text-xs text-muted-foreground">chats with a question it couldn&apos;t answer</p>
                  </div>
                </div>
                <p className="mt-4 text-xs text-muted-foreground">Visitors rate answers with a thumbs up or down. The assistant only answers from your site, so every gap on the right is something to add to a service page or FAQ.</p>
              </div>
              <div className="border border-border bg-background p-4">
                <p className={`${meta} mb-3`}>Questions the chat couldn&apos;t answer</p>
                <Bars rows={m.chat.unanswered.map((u) => ({ label: u.label, n: u.n }))} empty="None in this period. The assistant answered everything from your site." />
              </div>
            </div>
          )}
          <div className="border border-border bg-background p-4">
            <p className={`${meta} mb-3`}>Member company scorecard</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[34rem] text-sm">
                <thead><tr className="text-left text-xs text-muted-foreground"><th className="pb-1 font-normal">Company</th><th className="pb-1 text-right font-normal">Requests</th><th className="pb-1 text-right font-normal">Booked</th><th className="pb-1 text-right font-normal">Avg reply</th><th className="pb-1 text-right font-normal">Overdue</th><th className="pb-1 text-right font-normal">Booked value</th></tr></thead>
                <tbody>
                  {m.scorecard.map((r) => (
                    <tr key={r.name} className="border-t border-border">
                      <td className="py-1.5">{r.name}</td>
                      <td className="py-1.5 text-right tabular-nums">{r.leads}</td>
                      <td className="py-1.5 text-right tabular-nums">{r.booked}{r.bookedPct !== null ? <span className="text-muted-foreground"> ({r.bookedPct}%)</span> : null}</td>
                      <td className="py-1.5 text-right tabular-nums text-muted-foreground">{r.avgFirstReplyMin === null ? "n/a" : formatWait(r.avgFirstReplyMin)}</td>
                      <td className={`py-1.5 text-right tabular-nums ${r.overdue ? "font-semibold text-primary" : "text-muted-foreground"}`}>{r.overdue}</td>
                      <td className="py-1.5 text-right tabular-nums">{r.valueCents ? money(r.valueCents) : "n/a"}</td>
                    </tr>
                  ))}
                  {!m.scorecard.length && <tr><td colSpan={6} className="py-3 text-muted-foreground">No requests in this period.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="border border-border bg-background p-4">
              <p className={`${meta} mb-3`}>Setup checklist</p>
              {m.health && (
                <ul className="space-y-2 text-sm">
                  <Check ok={m.health.emailConfigured} good="Email sending is set up" bad="Email is not set up: office and assignment emails are not being sent (add RESEND_API_KEY in Vercel)" />
                  <Check ok={m.health.cronConfigured} good="Daily reminder job is secured" bad="Reminder job is not secured (add CRON_SECRET in Vercel)" />
                  <Check ok={m.health.coordinators > 0} good={`${m.health.coordinators} coordinator${m.health.coordinators === 1 ? "" : "s"}`} bad="No coordinators yet: nothing can be auto-assigned" />
                  <Check ok={m.health.unattached === 0} good="Every coordinator is attached to a company" bad={`${m.health.unattached} coordinator${m.health.unattached === 1 ? " is" : "s are"} not attached to a company`} />
                  <Check ok={m.health.onCall > 0} good={`${m.health.onCall} on call for urgent leads`} bad="Nobody is on call: urgent leads go to the normal rotation" />
                  <Check ok={m.health.membersWithoutCoordinator.length === 0} good="Every member company has a coordinator" bad={`No coordinator for: ${m.health.membersWithoutCoordinator.join(", ")} (head office covers them)`} />
                </ul>
              )}
            </div>
            <div className="border border-border bg-background p-4">
              <p className={`${meta} mb-3`}>Inspection reminders</p>
              <div className="grid grid-cols-3 gap-3">
                <div><p className="font-display text-3xl font-bold tabular-nums">{m.reminders.active}</p><p className="text-xs text-muted-foreground">active sign-ups</p></div>
                <div><p className="font-display text-3xl font-bold tabular-nums">{m.reminders.sent}</p><p className="text-xs text-muted-foreground">reminders sent</p></div>
                <div><p className="font-display text-3xl font-bold tabular-nums">{m.reminders.unsubscribed}</p><p className="text-xs text-muted-foreground">unsubscribed</p></div>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">Repeat inspections are the steadiest work: {m.renewals.d30} due in the next 30 days.</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
