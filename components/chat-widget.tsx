"use client";

import { useChat } from "@ai-sdk/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowDown, ArrowRight, Check, MessageSquare, Phone, RotateCw, Send, Square, WifiOff, X } from "lucide-react";
import { company } from "@/lib/site-data";
import { officeStatus } from "@/lib/office-hours";

const STARTERS = [
  "What services do you offer?",
  "Who serves my city?",
  "Are our inspections due?",
  "I need a quote",
];

// Offered after an answer: the next step a building manager actually takes.
const FOLLOW_UPS = ["Book an inspection", "Is my system due?", "What does it cost?"];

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
// One exponential ease-out for every transition in the widget.
const ease = "ease-[cubic-bezier(0.16,1,0.3,1)]";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, error, stop, regenerate } = useChat();
  const busy = status === "submitted" || status === "streaming";
  const endRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const [atBottom, setAtBottom] = useState(true);
  const pathname = usePathname();
  const connected = useOnline();
  const team = useTeamOnline();

  // Follow the reply only while the reader is already at the bottom; scrolling up to re-read an
  // earlier answer must not yank them back down mid-stream.
  useEffect(() => {
    if (atBottom) endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, status, atBottom]);

  // Keyboard and screen-reader users land in the panel when it opens and return to the
  // launcher when it closes, instead of being dropped on <body>.
  useEffect(() => {
    if (open) panelRef.current?.focus();
    else if (wasOpen.current) launcherRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  // Document-level, not on the panel: clicking a suggestion removes the button that had focus, and
  // a panel-scoped handler would stop firing once focus fell back to <body>.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (pathname.startsWith("/portal")) return null;

  const send = (text: string) => {
    text = text.trim();
    if (!text || busy || !connected) return;
    sendMessage({ text });
    setInput("");
  };

  // Green only means an office is open (Mon-Fri 8-5 local, not a stat holiday); the AI answers either way.
  const statusLabel = !connected ? "You're offline" : team === null ? "\u00a0" : team ? "Offices open" : "After hours";
  const dot = team ? "bg-success-signal" : "border border-current bg-transparent";
  const lastIsAnswer = messages.length > 0 && messages[messages.length - 1].role === "assistant";
  const showFollowUps = status === "ready" && lastIsAnswer && connected && !error;

  if (!open) {
    return (
      <button
        ref={launcherRef}
        onClick={() => setOpen(true)}
        aria-label={`Open chat assistant. ${statusLabel}`}
        className={`fx-chat-launcher fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-[max(1.25rem,env(safe-area-inset-right))] z-50 flex items-center gap-2.5 rounded-sm bg-primary px-4 py-3.5 text-primary-foreground shadow-[0_10px_28px_-12px_oklch(0.2_0.02_260/0.45)] transition duration-300 ${ease} [@media(max-height:26rem)]:py-2.5 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-12px_oklch(0.2_0.02_260/0.5)] active:translate-y-0 active:scale-[0.98] ${focus}`}
      >
        <span className="fx-chat-icon relative">
          <MessageSquare className="size-5" strokeWidth={1.75} />
          {team && connected && <span className="absolute -right-1 -top-1 size-2.5 rounded-full bg-success-signal ring-2 ring-primary" />}
        </span>
        <span className={`${meta} hidden sm:inline`}>Ask us</span>
      </button>
    );
  }

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Chat assistant"
      tabIndex={-1}
      // Full-screen sheet on phones (dvh tracks the on-screen keyboard), floating panel from sm up.
      // Height follows the viewport so tall screens get a longer transcript and short ones never
      // overflow; width stays within a readable measure. Entrance: .fx-chat-panel (3D unfold from the
      // launcher corner, app/fx-3d.css); a plain fade under reduced motion.
      className={`fx-chat-panel fixed inset-0 z-50 flex h-[100dvh] flex-col overflow-hidden bg-card text-card-foreground caret-primary selection:bg-primary/15 sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(42rem,calc(100dvh-2.5rem))] sm:w-[min(25rem,calc(100vw-2.5rem))] sm:rounded-sm sm:border sm:border-border sm:shadow-[0_24px_48px_-20px_oklch(0.2_0.02_260/0.35)] xl:w-[27rem]`}
    >
      {/* Charcoal cover strip, like the site's utility bar */}
      <div className={`bg-secondary px-4 pb-3 pt-[max(0.875rem,env(safe-area-inset-top))] text-secondary-foreground [@media(max-height:26rem)]:pb-2 [@media(max-height:26rem)]:pt-2`}>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className={`font-display text-lg font-bold leading-tight [@media(max-height:26rem)]:text-base`}>Ask {company.shortName}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-secondary-foreground/80" aria-live="polite">
              {connected ? <span className={`size-2 shrink-0 rounded-full ${dot}`} aria-hidden /> : <WifiOff className="size-3.5 shrink-0" aria-hidden />}
              <span className="whitespace-nowrap font-semibold">{statusLabel}</span>
              {/* Reassurance, not critical: drop it on the narrowest phones rather than wrap the status */}
              {connected && team === false && <span className="hidden whitespace-nowrap min-[360px]:inline">· we reply next business day</span>}
            </p>
          </div>
          {/* -m-1 keeps the enlarged tap area from pushing the header taller */}
          <button onClick={() => setOpen(false)} aria-label="Close chat" className={`-m-1 grid size-9 place-items-center rounded-sm text-secondary-foreground/80 transition-colors pointer-coarse:size-11 hover:bg-secondary-foreground/10 hover:text-secondary-foreground ${focus}`}>
            <X className="size-5" />
          </button>
        </div>
      </div>

      {/* Always-visible life-safety line: the one red action in the panel */}
      <a
        href={company.emergencyPhoneHref}
        className={`flex items-center gap-2 bg-primary px-4 py-2 text-xs text-primary-foreground transition-colors hover:bg-primary/90 [@media(max-height:26rem)]:py-1.5 ${focus}`}
      >
        <Phone className="size-3.5 shrink-0" aria-hidden />
        {/* globals.css sets white-space: nowrap on every tel: link, which would clip this sentence on
            narrow screens; wrap the sentence but keep the number itself unbreakable. */}
        <span className="min-w-0 whitespace-normal">
          Impaired system? <span className="whitespace-nowrap font-bold tabular-nums">{company.emergencyPhone}</span>, 24/7. In a fire, call 911.
        </span>
      </a>

      {!connected && (
        <p className="border-b border-border bg-muted px-4 py-2 text-xs text-muted-foreground">
          No internet connection. Reconnect to send your message.
        </p>
      )}

      <div
        ref={logRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 48);
        }}
        className={`relative flex-1 space-y-5 overflow-y-auto overscroll-contain bg-background px-4 py-5 text-sm leading-relaxed [scrollbar-color:var(--color-border)_transparent] [scrollbar-width:thin] [@media(max-height:26rem)]:space-y-3 [@media(max-height:26rem)]:py-3`}
        aria-live="polite"
      >
        {messages.length === 0 && (
          <div className="space-y-4">
            <p className="text-pretty text-foreground">
              Ask about services, inspection schedules, or which local member serves your city.
            </p>
            <ul className="fx-chat-seq border-t border-border" aria-label="Common questions">
              {STARTERS.map((q, qi) => (
                <li key={q} className="border-b border-border" style={{ "--i": qi } as React.CSSProperties}>
                  <button
                    onClick={() => send(q)}
                    disabled={!connected}
                    className={`group flex min-h-11 w-full items-center justify-between gap-3 py-3 text-left font-medium text-foreground transition-colors hover:text-primary disabled:opacity-50 [@media(max-height:26rem)]:min-h-0 [@media(max-height:26rem)]:py-2 ${focus}`}
                  >
                    {q}
                    <ArrowRight className={`size-4 shrink-0 text-muted-foreground transition duration-300 ${ease} group-hover:translate-x-1 group-hover:text-primary`} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {messages.map((m) =>
          m.role === "user" ? (
            <div key={m.id} className="fx-chat-msg-user ml-auto w-fit max-w-[85%] rounded-sm bg-secondary px-3 py-2 text-secondary-foreground">
              {m.parts.map((p, i) => (p.type === "text" ? <span key={i} className="whitespace-pre-wrap break-words">{p.text}</span> : null))}
            </div>
          ) : (
            <div key={m.id} className="fx-chat-msg-bot mr-4 border-l border-accent pl-3 text-foreground">
              <div className="whitespace-pre-wrap break-words">
                {m.parts.map((p, i) => {
                  if (p.type === "text")
                    return (
                      <span key={i}>
                        <Rich text={p.text} />
                        {/* Caret on the answer still being written, so a pause reads as "working", not "finished" */}
                        {status === "streaming" && m.id === messages[messages.length - 1].id && (
                          <span className="ml-0.5 inline-block h-[1em] w-[0.4em] translate-y-[0.12em] bg-accent motion-safe:animate-pulse" aria-hidden />
                        )}
                      </span>
                    );
                  if (p.type === "tool-submitServiceRequest") {
                    if (p.state === "output-available" && (p.output as { ok?: boolean })?.ok)
                      return (
                        <span key={i} className={`${meta} mb-2 flex w-fit items-center gap-1.5 border border-success px-2 py-1 text-success`}>
                          <Check className="size-3.5" strokeWidth={2.5} aria-hidden /> Request sent to our team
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
          <div className="fx-chat-typing flex items-center gap-1 border-l border-accent py-1.5 pl-3" role="status" aria-label="Assistant is typing">
            {[0, 150, 300].map((d) => (
              <span key={d} className="fx-chat-dot size-1.5 rounded-full bg-muted-foreground" style={{ animationDelay: `${d}ms` }} />
            ))}
          </div>
        )}
        {showFollowUps && (
          <div className="fx-chat-seq flex flex-wrap gap-2 pt-1">
            {FOLLOW_UPS.map((q, qi) => (
              <button
                key={q}
                style={{ "--i": qi } as React.CSSProperties}
                onClick={() => send(q)}
                className={`rounded-sm border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground ${focus}`}
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="border-l border-primary pl-3 text-foreground">
            <p>
              {errorText(error) ?? "The assistant is unavailable right now."} Call{" "}
              <a href={company.phoneHref} className="font-semibold underline decoration-primary underline-offset-2">{company.phone}</a>{" "}
              or try again.
            </p>
            <button
              onClick={() => regenerate()}
              className={`mt-2 inline-flex items-center gap-1.5 rounded-sm border border-border px-2.5 py-1.5 text-xs font-medium transition-colors hover:border-foreground/40 ${focus}`}
            >
              <RotateCw className="size-3.5" aria-hidden /> Try again
            </button>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Reading an earlier answer while a new one streams in: offer the way back instead of forcing it */}
      {!atBottom && messages.length > 0 && (
        <button
          onClick={() => {
            setAtBottom(true);
            endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
          }}
          className={`absolute inset-x-0 bottom-[4.5rem] mx-auto flex w-fit items-center gap-1.5 rounded-sm border border-border bg-card px-3 py-1.5 text-xs font-medium shadow-[0_6px_16px_-8px_oklch(0.2_0.02_260/0.5)] transition-colors hover:border-foreground/40 ${focus}`}
        >
          <ArrowDown className="size-3.5" aria-hidden /> Latest
        </button>
      )}

      <form
        className={`flex gap-2 border-t border-border bg-card p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] [@media(max-height:26rem)]:p-2`}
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
          className="min-w-0 flex-1 rounded-sm border border-border bg-background px-3 py-2.5 text-base outline-none transition-colors placeholder:text-muted-foreground pointer-coarse:min-h-11 focus:border-primary focus:ring-1 focus:ring-primary sm:text-sm"
        />
        {/* While an answer streams, the same slot stops it: one control, never two competing buttons */}
        <button
          type={busy ? "button" : "submit"}
          onClick={busy ? () => stop() : undefined}
          disabled={busy ? false : !input.trim() || !connected}
          aria-label={busy ? "Stop generating" : "Send"}
          className={`grid shrink-0 place-items-center rounded-sm bg-primary px-3.5 text-primary-foreground transition duration-200 ${ease} pointer-coarse:min-w-11 hover:bg-primary/90 active:scale-95 disabled:opacity-40 disabled:active:scale-100 ${focus}`}
        >
          {busy ? <Square className="size-3.5 fill-current" /> : <Send className="size-4" />}
        </button>
      </form>
    </div>
  );
}
