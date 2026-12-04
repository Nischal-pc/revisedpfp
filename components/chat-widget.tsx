"use client";

import { useChat } from "@ai-sdk/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, MessageSquare, Send, WifiOff, X } from "lucide-react";
import { company } from "@/lib/site-data";
import { officeStatus } from "@/lib/office-hours";

const STARTERS = [
  "What services do you offer?",
  "Who serves my city?",
  "Are our inspections due?",
  "I need a quote",
];

// Only markdown links [label](url); no lookbehind so older iOS Safari can parse it.
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

function Rich({ text }: { text: string }) {
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    const [all, label, href] = m;
    out.push(text.slice(last, m.index));
    if (href.startsWith("/")) {
      out.push(<Link key={m.index} href={href} className="font-semibold underline decoration-accent underline-offset-2">{label}</Link>);
    } else if (/^(tel:|mailto:|https:\/\/)/.test(href)) {
      out.push(<a key={m.index} href={href} className="font-semibold underline decoration-accent underline-offset-2" target={href.startsWith("https") ? "_blank" : undefined} rel="noopener noreferrer">{label}</a>);
    } else {
      out.push(label); // unknown scheme (e.g. javascript:) → plain text
    }
    last = m.index + all.length;
  }
  out.push(text.slice(last));
  return <>{out}</>;
}

function errorText(error: Error) {
  try {
    return JSON.parse(error.message).error as string;
  } catch {
    return null;
  }
}

// Browser connectivity; the server snapshot assumes online so SSR and first paint match.
const subscribe = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};
const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine, () => true);

// "Team online" while any provincial office is open (same hours + holidays the bot uses). null until mounted (time-dependent).
function useTeamOnline() {
  const [online, setOnline] = useState<boolean | null>(null);
  useEffect(() => {
    const tick = () => setOnline(officeStatus().some((o) => o.open));
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);
  return online;
}

const meta = "font-display text-xs uppercase tracking-[0.2em]";

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, error } = useChat();
  const busy = status === "submitted" || status === "streaming";
  const endRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const connected = useOnline();
  const team = useTeamOnline();

  // Braces matter: an effect must return nothing or a cleanup function.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, status]);

  if (pathname.startsWith("/portal")) return null;

  const send = (text: string) => {
    text = text.trim();
    if (!text || busy || !connected) return;
    sendMessage({ text });
    setInput("");
  };

  const statusLabel = !connected ? "You're offline" : team === null ? " " : team ? "Team online" : "After hours";
  const dot = !connected ? "bg-muted-foreground" : team ? "bg-emerald-500" : "bg-amber-500";

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        aria-label={`Open chat assistant. ${statusLabel}`}
        className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-50 flex items-center gap-2.5 rounded-sm bg-primary px-4 py-3.5 text-primary-foreground shadow-[0_10px_28px_-12px_oklch(0.2_0.02_260/0.45)] transition hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <span className="relative">
          <MessageSquare className="size-5" />
          {team !== null && <span className={`absolute -right-1 -top-1 size-2.5 rounded-full ring-2 ring-primary ${dot}`} />}
        </span>
        <span className={`${meta} hidden sm:inline`}>Ask us</span>
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="Chat assistant"
      // Full screen on phones (dvh tracks the on-screen keyboard), floating panel from sm up. Fades/slides in where motion is allowed.
      className="fixed inset-0 z-50 flex h-[100dvh] flex-col overflow-hidden bg-card text-card-foreground transition duration-200 ease-out motion-safe:starting:translate-y-3 starting:opacity-0 sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[36rem] sm:max-h-[calc(100dvh-2.5rem)] sm:w-[25rem] sm:rounded-sm sm:border sm:border-border sm:shadow-[0_24px_48px_-20px_oklch(0.2_0.02_260/0.35)]"
    >
      {/* Charcoal cover strip with a red stamp rule, like the site header */}
      <div className="border-b-2 border-primary bg-secondary px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-secondary-foreground">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-display text-lg font-semibold uppercase tracking-[0.04em]">Ask {company.shortName}</p>
            <p className={`${meta} mt-0.5 flex items-center gap-1.5 text-secondary-foreground/75`} aria-live="polite">
              {connected ? <span className={`size-1.5 rounded-full ${dot}`} /> : <WifiOff className="size-3" />}
              {statusLabel}
              {connected && team === false && <span className="normal-case tracking-normal">· replies next business day</span>}
            </p>
          </div>
          <button onClick={() => setOpen(false)} aria-label="Close chat" className="-m-2 p-2 opacity-80 hover:opacity-100">
            <X className="size-5" />
          </button>
        </div>
      </div>

      {!connected && (
        <p className="border-b border-border bg-muted px-4 py-2 text-xs text-muted-foreground">
          No internet connection. Reconnect to send your message. Emergencies: call{" "}
          <a href={company.emergencyPhoneHref} className="font-semibold text-foreground underline">{company.emergencyPhone}</a>.
        </p>
      )}

      <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain bg-background px-4 py-5 text-sm leading-relaxed" aria-live="polite">
        {messages.length === 0 && (
          <div className="space-y-4">
            <p className="text-muted-foreground">
              Ask about services, inspection schedules or who serves your city. In a fire, call 911. For an impaired
              system, call{" "}
              <a href={company.emergencyPhoneHref} className="font-semibold text-foreground underline decoration-primary underline-offset-2">{company.emergencyPhone}</a>{" "}
              24/7.
            </p>
            <div>
              <p className={`${meta} mb-1 text-accent`}>Common questions</p>
              <ul className="divide-y divide-border border-y border-border">
                {STARTERS.map((q) => (
                  <li key={q}>
                    <button
                      onClick={() => send(q)}
                      disabled={!connected}
                      className="group flex w-full items-center justify-between gap-3 py-2.5 text-left text-foreground transition-colors hover:text-primary disabled:opacity-50"
                    >
                      {q}
                      <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {messages.map((m) =>
          m.role === "user" ? (
            <div key={m.id} className="ml-10 rounded-sm bg-secondary px-3 py-2 text-secondary-foreground">
              {m.parts.map((p, i) => (p.type === "text" ? <span key={i} className="whitespace-pre-wrap break-words">{p.text}</span> : null))}
            </div>
          ) : (
            <div key={m.id} className="mr-6 border-l-2 border-accent pl-3">
              <p className={`${meta} mb-1 text-accent`}>{company.shortName}</p>
              <div className="whitespace-pre-wrap break-words text-foreground">
                {m.parts.map((p, i) => {
                  if (p.type === "text") return <Rich key={i} text={p.text} />;
                  if (p.type === "tool-submitServiceRequest") {
                    if (p.state === "output-available" && (p.output as { ok?: boolean })?.ok)
                      return (
                        <span key={i} className={`${meta} mb-2 inline-block border-2 border-emerald-700 px-2 py-0.5 text-emerald-700`}>
                          ✓ Request sent to our team
                        </span>
                      );
                    if (p.state === "input-available") return <span key={i} className="mb-1 block text-muted-foreground">Sending request…</span>;
                  }
                  return null;
                })}
              </div>
            </div>
          ),
        )}

        {status === "submitted" && (
          <div className="flex items-center gap-1 border-l-2 border-accent py-1 pl-3" aria-label="Assistant is typing">
            {[0, 150, 300].map((d) => (
              <span key={d} className="size-1.5 rounded-full bg-muted-foreground motion-safe:animate-bounce" style={{ animationDelay: `${d}ms` }} />
            ))}
          </div>
        )}
        {error && (
          <p className="border-l-2 border-primary pl-3 text-foreground">
            {errorText(error) ?? "Sorry, the assistant is unavailable right now."} Call{" "}
            <a href={company.phoneHref} className="font-semibold underline">{company.phone}</a>.
          </p>
        )}
        <div ref={endRef} />
      </div>

      <form
        className="flex gap-2 border-t border-border bg-card p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={500}
          placeholder={connected ? "Type your question…" : "Waiting for connection…"}
          aria-label="Your message"
          enterKeyHint="send"
          // 16px on phones: iOS Safari zooms the page when focusing inputs smaller than that.
          className="min-w-0 flex-1 rounded-sm border border-border bg-background px-3 py-2.5 text-base outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary sm:text-sm"
        />
        <button
          type="submit"
          disabled={busy || !input.trim() || !connected}
          aria-label="Send"
          className="rounded-sm bg-primary px-3.5 text-primary-foreground transition hover:bg-primary/90 disabled:opacity-40"
        >
          <Send className="size-4" />
        </button>
      </form>
    </div>
  );
}
