"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Trash2, UserPlus } from "lucide-react";
import type { StaffMember } from "@/lib/team";

const input =
  "w-full rounded-sm border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary";
const label = "block text-xs font-display uppercase tracking-wider text-muted-foreground";

const ROLE_LABEL: Record<string, string> = {
  admin: "Admin",
  coordinator: "Coordinator",
  user: "No access",
};

type MemberOption = { slug: string; name: string };

export function TeamView({ staff, currentUserId, memberOptions }: { staff: StaffMember[]; currentUserId: string; memberOptions: MemberOption[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null);

  async function call(url: string, init: RequestInit) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...init });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "That did not work.");
      router.refresh();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not work.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function addStaff(form: FormData) {
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    const ok = await call("/api/admin/team", {
      method: "POST",
      body: JSON.stringify({
        name: form.get("name"),
        email,
        password,
        role: form.get("role"),
        memberSlug: form.get("memberSlug") || null,
        onCall: form.get("onCall") === "on",
      }),
    });
    if (ok) {
      setCreated({ email, password });
      setOpen(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Team</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Admins can do everything, including this page. A coordinator works the leads inbox: attach them to a member company and they see only that company's leads, or leave them on "All members" for head office.
          </p>
        </div>
        <button
          onClick={() => { setOpen((v) => !v); setCreated(null); }}
          className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
        >
          <UserPlus className="size-4" /> Add someone
        </button>
      </div>

      {created && (
        <div className="border border-success bg-background p-4 text-sm">
          <p className="font-semibold text-foreground">Account created for {created.email}</p>
          <p className="mt-1 text-muted-foreground">
            Give them this password in person or by phone, not by email, and ask them to change it after signing in.
          </p>
          <p className="mt-2 font-mono text-base text-foreground">{created.password}</p>
          <p className="mt-2 text-xs text-muted-foreground">This is the only time it is shown.</p>
        </div>
      )}

      {open && (
        <form
          action={addStaff}
          className="grid gap-4 border border-border bg-card p-4 sm:grid-cols-2"
        >
          <label className="block">
            <span className={label}>Name</span>
            <input name="name" required maxLength={100} className={`mt-1 ${input}`} />
          </label>
          <label className="block">
            <span className={label}>Email</span>
            <input name="email" type="email" required maxLength={200} className={`mt-1 ${input}`} />
          </label>
          <label className="block">
            <span className={label}>Temporary password</span>
            <input name="password" required minLength={12} className={`mt-1 ${input}`} />
            <span className="mt-1 block text-xs text-muted-foreground">At least 12 characters.</span>
          </label>
          <label className="block">
            <span className={label}>Role</span>
            <select name="role" defaultValue="coordinator" className={`mt-1 ${input}`}>
              <option value="coordinator">Coordinator — leads inbox only</option>
              <option value="admin">Admin — full access</option>
            </select>
          </label>
          <label className="block">
            <span className={label}>Member company</span>
            <select name="memberSlug" defaultValue="" className={`mt-1 ${input}`}>
              <option value="">All members (head office)</option>
              {memberOptions.map((m) => (
                <option key={m.slug} value={m.slug}>{m.name}</option>
              ))}
            </select>
            <span className="mt-1 block text-xs text-muted-foreground">Coordinators only; admins always see everything.</span>
          </label>
          <label className="flex items-center gap-2 self-end pb-2 text-sm text-foreground">
            <input type="checkbox" name="onCall" className="size-4 accent-primary" />
            On call for urgent leads
          </label>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={busy}
              className="min-h-11 rounded-sm bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {busy ? "Creating…" : "Create account"}
            </button>
          </div>
        </form>
      )}

      {error && <p className="text-sm text-primary">{error}</p>}

      <ul className="border-t border-border">
        {staff.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3">
            <div className="min-w-0">
              <p className="font-medium text-foreground">
                {m.name}
                {m.id === currentUserId && <span className="ml-2 text-xs text-muted-foreground">(you)</span>}
              </p>
              <p className="truncate text-sm text-muted-foreground">{m.email}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {m.role === "coordinator" && (
                <>
                  <select
                    value={m.memberSlug ?? ""}
                    disabled={busy}
                    onChange={(e) => call(`/api/admin/team/${m.id}`, { method: "PATCH", body: JSON.stringify({ memberSlug: e.target.value || null }) })}
                    className="min-h-11 max-w-[14rem] rounded-sm border border-border bg-background px-2 text-sm disabled:opacity-60"
                    aria-label={`Member company for ${m.name}`}
                  >
                    <option value="">All members</option>
                    {memberOptions.map((o) => (
                      <option key={o.slug} value={o.slug}>{o.name}</option>
                    ))}
                  </select>
                  <label className="flex min-h-11 items-center gap-1.5 text-sm text-foreground">
                    <input
                      type="checkbox"
                      checked={m.onCall}
                      disabled={busy}
                      onChange={(e) => call(`/api/admin/team/${m.id}`, { method: "PATCH", body: JSON.stringify({ onCall: e.target.checked }) })}
                      className="size-4 accent-primary"
                    />
                    On call
                  </label>
                </>
              )}
              <select
                value={m.role}
                disabled={busy || m.id === currentUserId}
                onChange={(e) =>
                  call(`/api/admin/team/${m.id}`, { method: "PATCH", body: JSON.stringify({ role: e.target.value }) })
                }
                className="min-h-11 rounded-sm border border-border bg-background px-2 text-sm disabled:opacity-60"
                aria-label={`Role for ${m.name}`}
              >
                {Object.entries(ROLE_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
              <button
                onClick={() => {
                  if (confirm(`Remove ${m.email}? They will lose access immediately.`)) {
                    call(`/api/admin/team/${m.id}`, { method: "DELETE" });
                  }
                }}
                disabled={busy || m.id === currentUserId}
                aria-label={`Remove ${m.name}`}
                className="grid size-11 place-items-center rounded-sm border border-border text-muted-foreground hover:border-primary hover:text-primary disabled:opacity-40"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
