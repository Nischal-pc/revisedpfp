"use client";

import { useEffect, useState } from "react";
import { formatWait } from "@/lib/sla";
import type { Metrics } from "@/lib/metrics";

const meta = "font-display text-[0.7rem] uppercase tracking-[0.16em] text-muted-foreground";
const RANGES = [7, 30, 90] as const;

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

function Kpi({ label, value, sub, tone }: { label: string; value: string; sub?: React.ReactNode; tone?: "bad" | "good" }) {
  return (
    <div className={`border border-border border-t-2 bg-background p-4 ${tone === "bad" ? "border-t-primary" : tone === "good" ? "border-t-success" : "border-t-foreground"}`}>
      <p className={meta}>{label}</p>
      <p className={`mt-2 font-display text-4xl font-bold tabular-nums leading-none ${tone === "bad" ? "text-primary" : tone === "good" ? "text-success" : "text-foreground"}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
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
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Kpi label="Requests" value={String(m.leads)} sub={<Delta now={m.leads} prev={m.leadsPrev} />} />
            <Kpi label="Booked" value={String(m.booked)} tone={m.booked ? "good" : undefined} sub={m.bookedRate === null ? "no requests yet" : `${m.bookedRate}% of requests`} />
            <Kpi label="Avg. time to first reply" value={m.avgFirstContactMin === null ? "n/a" : formatWait(m.avgFirstContactMin)} sub="office hours only" />
            <Kpi label="Overdue now" value={String(m.overdue)} tone={m.overdue ? "bad" : undefined} sub="waiting 4h+ with no reply" />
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
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="border border-border bg-background p-4">
              <p className={`${meta} mb-3`}>Requests by member company</p>
              <Bars rows={m.byMember.map((r) => ({ label: r.name, n: r.leads, extra: `${r.booked} booked` }))} empty="No requests in this period." />
            </div>
            <div className="border border-border bg-background p-4">
              <p className={`${meta} mb-3`}>What people ask the chat about</p>
              <Bars rows={m.topics} empty="No tagged chat topics in this period." />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
