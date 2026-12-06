"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** Admin-only: the lead rows with a checkbox each, select all, and a permanent bulk delete. */
export function BulkLeads({ items }: { items: { id: string; node: React.ReactNode }[] }) {
  const router = useRouter();
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const all = picked.size === items.length && items.length > 0;

  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  async function remove() {
    if (!window.confirm(`Permanently delete ${picked.size} lead${picked.size === 1 ? "" : "s"}? This cannot be undone.`)) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/leads/bulk-delete", {
      method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: [...picked] }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) { setError("Couldn't delete. Try again."); return; }
    setPicked(new Set());
    router.refresh();
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-3 border border-b-0 border-border bg-background px-4 py-2 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" className="size-4 accent-primary" checked={all} onChange={() => setPicked(all ? new Set() : new Set(items.map((i) => i.id)))} />
          Select all ({items.length})
        </label>
        {picked.size > 0 && (
          <>
            <span className="text-muted-foreground">{picked.size} selected</span>
            <button type="button" onClick={remove} disabled={busy} className={`ml-auto min-h-9 border border-primary px-3 text-xs font-semibold uppercase tracking-wider text-primary hover:bg-primary hover:text-primary-foreground disabled:opacity-50 ${focus}`}>
              {busy ? "Deleting…" : `Delete ${picked.size}`}
            </button>
          </>
        )}
        {error && <span className="text-xs text-primary">{error}</span>}
      </div>
      <ul className="divide-y divide-border border border-border bg-background">
        {items.map((i) => (
          <li key={i.id} className="flex items-stretch">
            <label className="flex items-center px-3" aria-label="Select lead">
              <input type="checkbox" className="size-4 accent-primary" checked={picked.has(i.id)} onChange={() => toggle(i.id)} />
            </label>
            <div className="min-w-0 flex-1">{i.node}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
