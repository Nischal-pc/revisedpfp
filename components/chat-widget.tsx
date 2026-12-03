"use client";

import { useChat } from "@ai-sdk/react";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle, Send, X } from "lucide-react";
import { company } from "@/lib/site-data";

const STARTERS = [
  "What services do you offer?",
  "Who serves my city?",
  "How often do sprinklers need inspection?",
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
      out.push(<Link key={m.index} href={href} className="font-medium underline">{label}</Link>);
    } else if (/^(tel:|mailto:|https:\/\/)/.test(href)) {
      out.push(<a key={m.index} href={href} className="font-medium underline" target={href.startsWith("https") ? "_blank" : undefined} rel="noopener noreferrer">{label}</a>);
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

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, error } = useChat();
  const busy = status === "submitted" || status === "streaming";
  const endRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // Braces matter: an effect must return nothing or a cleanup function.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, status]);

  if (pathname.startsWith("/portal")) return null;

  const send = (text: string) => {
    text = text.trim();
    if (!text || busy) return;
    sendMessage({ text });
    setInput("");
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        aria-label="Open chat assistant"
        className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-50 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg hover:opacity-90"
      >
        <MessageCircle className="size-6" />
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="Chat assistant"
      // Full screen on phones (dvh tracks the on-screen keyboard), floating panel from sm up.
      className="fixed inset-0 z-50 flex h-[100dvh] flex-col overflow-hidden bg-card text-card-foreground sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[34rem] sm:max-h-[calc(100dvh-2.5rem)] sm:w-[24rem] sm:rounded-xl sm:border sm:border-border sm:shadow-2xl"
    >
      <div className="flex items-center justify-between bg-primary px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-primary-foreground">
        <span className="font-semibold">Ask {company.shortName}</span>
        <button onClick={() => setOpen(false)} aria-label="Close chat" className="-m-2 p-2">
          <X className="size-5" />
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4 text-sm" aria-live="polite">
        {messages.length === 0 && (
          <>
            <p className="text-muted-foreground">
              Hi! Ask about our services, inspection schedules or which member serves your city. For emergencies call{" "}
              <a href={company.phoneHref} className="underline">{company.phone}</a>; in a fire, call 911.
            </p>
            <div className="flex flex-wrap gap-2">
              {STARTERS.map((q) => (
                <button
                  key={q}
                  onClick={() => send(q)}
                  className="rounded-full border border-border px-3 py-1.5 text-left hover:bg-muted"
                >
                  {q}
                </button>
              ))}
            </div>
          </>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={`whitespace-pre-wrap break-words rounded-lg px-3 py-2 ${m.role === "user" ? "ml-8 bg-primary text-primary-foreground" : "mr-8 bg-muted"}`}
          >
            {m.parts.map((p, i) => {
              if (p.type === "text") return <Rich key={i} text={p.text} />;
              if (p.type === "tool-submitServiceRequest") {
                if (p.state === "output-available" && (p.output as { ok?: boolean })?.ok)
                  return <span key={i} className="mb-1 block font-medium text-green-700">✓ Request sent to our team</span>;
                if (p.state === "input-available") return <span key={i} className="mb-1 block text-muted-foreground">Sending request…</span>;
              }
              return null;
            })}
          </div>
        ))}
        {status === "submitted" && <p className="text-muted-foreground">Typing…</p>}
        {error && (
          <p className="text-destructive">
            {errorText(error) ?? "Sorry, the assistant is unavailable."} You can also call{" "}
            <a href={company.phoneHref} className="underline">{company.phone}</a>.
          </p>
        )}
        <div ref={endRef} />
      </div>

      <form
        className="flex gap-2 border-t border-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={500}
          placeholder="Type your question…"
          aria-label="Your message"
          enterKeyHint="send"
          // 16px on phones: iOS Safari zooms the page when focusing inputs smaller than that.
          className="min-w-0 flex-1 rounded-md border border-border bg-background px-3 py-2 text-base outline-none focus:ring-2 focus:ring-primary sm:text-sm"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          aria-label="Send"
          className="rounded-md bg-primary px-3 text-primary-foreground disabled:opacity-50"
        >
          <Send className="size-4" />
        </button>
      </form>
    </div>
  );
}
