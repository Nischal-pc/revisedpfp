"use client";

import { useChat } from "@ai-sdk/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowDown, ArrowRight, ChevronDown, ImagePlus, MessageCircle, Phone, RotateCw, Send, Square, ThumbsDown, ThumbsUp, WifiOff, X } from "lucide-react";
import { company as siteCompany, services } from "@/lib/site-data";
import { useLiveCompany } from "@/components/site-contact";
import { MAX_IMAGE_BYTES, shrinkImage } from "@/lib/shrink-image";
import { CHAT_ASK_EVENT, CHAT_FINISH_EVENT, chatSessionId, clearChatSession, DeficiencyCard, ReminderCard, RequestCard, type Deficiency, type RequestPrefill } from "@/components/chat-cards";
import { officeStatus } from "@/lib/office-hours";

const STARTERS = [
  "What services do you offer?",
  "Who serves my city?",
  "Are our inspections due?",
  "Help with an inspection report",
];

// One-time greeting above the launcher, matched to the page so it reads as help, not a pop-up.
// When the greeting may show (localStorage, so it survives reloads and new visits):
//  - ignored: it shows again on the next page load or visit
//  - closed with X: quiet for 7 days
//  - they used the chat: never again
// Within one page load it shows at most once, so moving between pages does not re-trigger it.
const TEASER_DISMISSED = "fpsc-teaser-dismissed-at";
const CHATTED = "fpsc-chatted";
const QUIET_MS = 7 * 86_400_000;
let teaserShownThisLoad = false;

/** Pure rule, exported for testing: may the greeting show, given what is stored? */
export function teaserAllowed(dismissedAt: string | null, chatted: string | null, now = Date.now()) {
  if (chatted) return false;
  const at = Number(dismissedAt);
  return !(dismissedAt && Number.isFinite(at) && now - at < QUIET_MS);
}
type Teaser = { text: string; chips: string[] };
function teaserFor(pathname: string): Teaser {
  const slug = pathname.match(/^\/services\/([^/]+)/)?.[1];
  const svc = slug ? services.find((s) => s.slug === slug) : undefined;
  if (svc)
    return {
      text: `Looking after ${svc.name.toLowerCase()}? I can tell you when the next inspection is due, or book one.`,
      chips: [`Is an inspection due for my ${svc.name.toLowerCase()}?`, "Book an inspection", "Get a quote"],
    };
  if (pathname.startsWith("/service-areas") || pathname.startsWith("/locations"))
    return { text: "Tell me your city and I'll connect you with the local team that serves it.", chips: ["Who serves my city?", "Book an inspection"] };
  if (pathname.startsWith("/contact")) return { text: "Prefer to chat? I can book an inspection or get you a quote right here.", chips: ["Book an inspection", "Get a quote"] };
  return { text: "Hi there. Need an inspection booked, a due date checked or a quote?", chips: ["Book an inspection", "Is my system due?", "Get a quote"] };
}

// Offered after an answer: the next step a building manager actually takes.
const FOLLOW_UPS = ["Book an inspection", "Is my system due?", "Get a quote"];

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

const CHAT_STORE = "fpsc-chat";
const RATED_STORE = "fpsc-chat-rated";

/**
 * "Was this helpful?" under the latest answer. One rating per answer (remembered for the visit), and
 * a "not helpful" offers the two ways forward instead of a dead end. Ratings feed the owner's dashboard.
 */
function AnswerFeedback({ messageId, onRetry }: { messageId: string; onRetry: () => void }) {
  const company = useLiveCompany(); // live phone, email and hours from the admin settings
  const [rated, setRated] = useState<"up" | "down" | null>(null);
  useEffect(() => {
    try {
      const all = JSON.parse(sessionStorage.getItem(RATED_STORE) ?? "{}") as Record<string, "up" | "down">;
      setRated(all[messageId] ?? null);
    } catch {
      setRated(null);
    }
  }, [messageId]);

  const rate = (v: "up" | "down") => {
    setRated(v);
    try {
      const all = JSON.parse(sessionStorage.getItem(RATED_STORE) ?? "{}");
      sessionStorage.setItem(RATED_STORE, JSON.stringify({ ...all, [messageId]: v }));
    } catch {
      // storage blocked: the rating still goes to the server
    }
    fetch("/api/chat/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: chatSessionId(), helpful: v === "up" }),
    }).catch(() => {});
  };

  const btn = `grid size-8 place-items-center rounded-sm border border-border text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground pointer-coarse:size-10 ${focus}`;
  if (rated === "up") return <p className="text-xs text-muted-foreground" role="status">Thanks for the feedback.</p>;
  if (rated === "down")
    return (
      <p className="text-xs text-muted-foreground" role="status">
        Sorry that missed. <button type="button" onClick={onRetry} className="font-semibold text-foreground underline underline-offset-2">Try a different answer</button> or call{" "}
        <a href={company.phoneHref} className="font-semibold text-foreground underline underline-offset-2">{company.phone}</a>.
      </p>
    );
  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <span>Was this helpful?</span>
      <button type="button" aria-label="Yes, helpful" onClick={() => rate("up")} className={btn}><ThumbsUp className="size-3.5" /></button>
      <button type="button" aria-label="No, not helpful" onClick={() => rate("down")} className={btn}><ThumbsDown className="size-3.5" /></button>
    </div>
  );
}

const meta = "font-display text-xs uppercase tracking-[0.2em]";
// One exponential ease-out for every transition in the widget.
const ease = "ease-[cubic-bezier(0.16,1,0.3,1)]";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function ChatWidget() {
  const company = useLiveCompany(); // live phone, email and hours from the admin settings
  const [open, setOpen] = useState(false);
  // The panel stays mounted while it folds away; `closing` drives the exit, then it unmounts.
  const [closing, setClosing] = useState(false);
  const hasOpened = useRef(false);
  const [teaser, setTeaser] = useState<Teaser | null>(null);
  // A short "typing..." beat before the message lands: it reads as a person, not a pop-up.
  const [teaserTyping, setTeaserTyping] = useState(true);
  useEffect(() => {
    if (!teaser) return;
    setTeaserTyping(true);
    const t = window.setTimeout(() => setTeaserTyping(false), 1100);
    return () => window.clearTimeout(t);
  }, [teaser]);
  // How many messages came back from storage: those are already part of the conversation, so they
  // should not fly in one by one when the panel is next opened. Anything after them is new.
  const restoredCount = useRef(0);
  const [input, setInput] = useState("");
  // One photo at a time: a building manager sends the panel or the tag, not an album. Held as a
  // data URL because that is the shape the chat transport wants, and it needs no object-URL cleanup.
  const [photo, setPhoto] = useState<{ url: string; name: string; type: string } | null>(null);
  const [photoError, setPhotoError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const { messages, setMessages, sendMessage, status, error, stop, regenerate } = useChat();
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

  // Carry the conversation across a page change or a refresh. sessionStorage, not localStorage:
  // it follows this visit only, so a shared office machine never shows the next person the last
  // one's questions, and nobody comes back next week to a stale thread.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(CHAT_STORE);
      if (!saved) return;
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length) {
        setMessages(parsed);
        restoredCount.current = parsed.length;
      }
    } catch {
      sessionStorage.removeItem(CHAT_STORE);
    }
  }, [setMessages]);

  useEffect(() => {
    if (status !== "ready" && status !== "error") return;
    try {
      // Strip photos before saving: a data URL or two would exhaust sessionStorage and lose the
      // whole thread. The text of the exchange is what is worth resuming.
      const light = messages.slice(-20).map((m) => ({
        ...m,
        parts: (m.parts ?? []).filter((p) => p.type !== "file"),
      }));
      if (messages.length) sessionStorage.setItem(CHAT_STORE, JSON.stringify(light));
      else sessionStorage.removeItem(CHAT_STORE);
    } catch {
      // storage full or blocked (private mode): the chat still works, it just will not resume
    }
  }, [messages, status]);

  // Let the panel fold away before it unmounts. Reduced motion skips straight to closed, and a
  // timer backs up the animation in case it never runs.
  const closePanel = () => {
    if (closing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOpen(false);
      return;
    }
    setClosing(true);
    window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
    }, 420);
  };

  // End this conversation: clear the thread, its saved copy and the session id, so the next question
  // or the next person starts clean and the next lead is not attached to this chat.
  const resetChat = () => {
    stop();
    setMessages([]);
    try {
      sessionStorage.removeItem(CHAT_STORE);
    } catch {
      // storage blocked: nothing to remove
    }
    clearChatSession();
    try {
      sessionStorage.removeItem(RATED_STORE);
    } catch {
      // storage blocked
    }
    restoredCount.current = 0;
    setInput("");
    clearPhoto();
  };

  // Signals from the request card's "anything else?" buttons.
  useEffect(() => {
    const ask = () => send("I have another question");
    const finish = () => {
      resetChat();
      closePanel();
    };
    window.addEventListener(CHAT_ASK_EVENT, ask);
    window.addEventListener(CHAT_FINISH_EVENT, finish);
    return () => {
      window.removeEventListener(CHAT_ASK_EVENT, ask);
      window.removeEventListener(CHAT_FINISH_EVENT, finish);
    };
  });

  // Keyboard and screen-reader users land in the panel when it opens and return to the
  // launcher when it closes, instead of being dropped on <body>.
  useEffect(() => {
    if (open) panelRef.current?.focus();
    else if (wasOpen.current) launcherRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  // Greet on intent, by the rules above. Never on the staff portal, never with a conversation underway.
  useEffect(() => {
    if (open || pathname.startsWith("/portal")) return setTeaser(null);
    // Already shown in this page load: an ignored greeting must not follow them to the next page.
    if (teaserShownThisLoad || hasOpened.current) return setTeaser(null);
    let allowed = false;
    try {
      allowed = teaserAllowed(localStorage.getItem(TEASER_DISMISSED), localStorage.getItem(CHATTED)) && !sessionStorage.getItem(CHAT_STORE);
    } catch {
      allowed = false; // storage blocked: stay quiet rather than risk greeting on every page
    }
    if (!allowed) return;
    // Show on intent: once they scroll past the first screen (they are reading), or after 7s.
    let done = false;
    const show = () => {
      if (done) return;
      done = true;
      teaserShownThisLoad = true;
      setTeaser(teaserFor(pathname));
    };
    const timer = window.setTimeout(show, 7000);
    const onScroll = () => window.scrollY > window.innerHeight * 0.6 && show();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [open, pathname]);

  /** X on the greeting: quiet for 7 days. */
  const dismissTeaser = () => {
    setTeaser(null);
    try {
      localStorage.setItem(TEASER_DISMISSED, String(Date.now()));
    } catch {
      // storage blocked: it stays closed for this page load
    }
  };
  /** They opened the chat: they know it is there, so never greet them again. */
  const markChatted = () => {
    setTeaser(null);
    try {
      localStorage.setItem(CHATTED, "1");
    } catch {
      // storage blocked
    }
  };

  // Document-level, not on the panel: clicking a suggestion removes the button that had focus, and
  // a panel-scoped handler would stop firing once focus fell back to <body>.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closePanel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, closing]);

  if (pathname.startsWith("/portal")) return null;

  const send = (text: string) => {
    text = text.trim();
    // A photo on its own is a complete question here ("what is this?"), so text is only required
    // when there is nothing attached.
    if ((!text && !photo) || busy || !connected) return;
    const files = photo
      ? [{ type: "file" as const, mediaType: photo.type, url: photo.url, filename: photo.name }]
      : undefined;
    // The page they are on is context the answer should start from; the server resolves it against
    // known slugs, so nothing typed into the URL reaches the prompt.
    sendMessage(
      { text: text || "What is this, and what service does it need?", files },
      { body: { page: pathname, sessionId: chatSessionId() } },
    );
    setInput("");
    clearPhoto();
  };

  const clearPhoto = () => {
    setPhoto(null);
    setPhotoError("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    setPhotoError("");
    if (!file.type.startsWith("image/")) {
      setPhotoError("That file is not a photo.");
      return;
    }
    const shrunk = await shrinkImage(file).catch(() => file);
    if (shrunk.size > MAX_IMAGE_BYTES) {
      setPhotoError("That photo is too large to send. Try a smaller one.");
      return;
    }
    try {
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(shrunk);
      });
      setPhoto({ url, name: shrunk.name, type: shrunk.type });
    } catch {
      setPhotoError("That photo could not be read. Try another.");
    }
  };

  // Green only means an office is open (Mon-Fri 8-5 local, not a stat holiday); the AI answers either way.
  const statusLabel = !connected ? "You're offline" : team === null ? "\u00a0" : team ? "Offices open" : "After hours";
  const dot = team ? "bg-success-signal" : "border border-current bg-transparent";
  const lastIsAnswer = messages.length > 0 && messages[messages.length - 1].role === "assistant";
  const showFollowUps = status === "ready" && lastIsAnswer && connected && !error;

  const live = team && connected;
  const openChat = (ask?: string) => {
    hasOpened.current = true;
    markChatted();
    setOpen(true);
    if (ask) window.setTimeout(() => send(ask), 60);
  };
  // Stays on screen while the chat is open (from sm up) and becomes its close control, the way the
  // best chat products behave: the panel rises out of the button and folds back into it.
  const launcher = (
    <>
      {teaser && !open && (
        <div
          role="dialog"
          aria-label={`Message from the ${company.shortName} assistant`}
          className="fx-chat-teaser fixed bottom-[calc(max(1.25rem,env(safe-area-inset-bottom))+5.5rem)] right-[max(1.25rem,env(safe-area-inset-right))] z-50 w-[min(20rem,calc(100vw-2.5rem))]"
        >
          <div className="relative rounded-2xl rounded-br-md border border-border bg-card p-4 pr-10 text-card-foreground shadow-[0_22px_50px_-18px_oklch(0.2_0.02_260/0.45)]">
            <div className="mb-2.5 flex items-center gap-2.5">
              <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-secondary">
                {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG */}
                <img src={company.logo} alt="" className="size-5" />
                {live && <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full bg-success-signal ring-2 ring-card" aria-hidden />}
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block text-sm font-semibold text-foreground">{company.shortName} Assistant</span>
                <span className="block text-xs text-muted-foreground">{live ? "Online now · replies instantly" : "Replies instantly, day or night"}</span>
              </span>
            </div>
            {teaserTyping ? (
              <span className="flex h-10 items-center gap-1 pl-0.5" role="status" aria-label="Typing">
                {[0, 150, 300].map((d) => <span key={d} className="fx-chat-dot size-1.5 rounded-full bg-muted-foreground" style={{ animationDelay: `${d}ms` }} />)}
              </span>
            ) : (
              <p className="fx-chat-teaser-msg text-sm leading-snug text-foreground">{teaser.text}</p>
            )}
            <button type="button" onClick={dismissTeaser} aria-label="Dismiss" className={`absolute right-2 top-2 grid size-7 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground ${focus}`}>
              <X className="size-4" />
            </button>
          </div>
          {/* One tap starts the conversation: the biggest lift in chat engagement is not having to type first */}
          {!teaserTyping && (
            <div className="mt-2 flex flex-wrap justify-end gap-1.5">
              {teaser.chips.map((c, i) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => openChat(c)}
                  style={{ "--i": i } as React.CSSProperties}
                  className={`fx-chat-chip rounded-full border border-primary/40 bg-card px-3.5 py-2 text-sm font-semibold text-primary shadow-sm transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground pointer-coarse:py-2.5 ${focus}`}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <button
        ref={launcherRef}
        onClick={() => (open ? closePanel() : openChat())}
        data-returning={hasOpened.current || undefined}
        data-live={live || undefined}
        data-open={open || undefined}
        aria-expanded={open}
        aria-label={open ? "Close chat" : `Open chat assistant. ${statusLabel}`}
        className={`fx-chat-launcher fx-chat-round group fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-[max(1.25rem,env(safe-area-inset-right))] z-50 size-[3.75rem] rounded-full text-white ${open ? "max-sm:hidden" : ""} ${focus}`}
      >
        {/* Slide-out label on hover, desktop only (the Drift/HubSpot pattern) */}
        {!open && !teaser && (
          <span className="fx-chat-hint pointer-events-none absolute right-[calc(100%+0.75rem)] top-1/2 hidden -translate-y-1/2 whitespace-nowrap rounded-full bg-secondary px-3.5 py-2 text-sm font-semibold text-secondary-foreground shadow-lg sm:block">
            Chat with us
          </span>
        )}
        <span className="fx-chat-face absolute inset-0 grid place-items-center rounded-full">
          {/* Closed: the chosen face. Open: a chevron to fold the chat away. */}
          <span className="fx-chat-glyph-chat relative grid place-items-center">
            {/* Ember: a white bubble with red typing dots on charcoal, inside a red-to-amber ember ring */}
            <MessageCircle className="size-[1.85rem]" fill="currentColor" strokeWidth={1.5} aria-hidden />
            <span className="absolute inset-0 flex items-center justify-center gap-[3px] pb-[1px]" aria-hidden>
              {[0, 1, 2].map((i) => <span key={i} className="fx-chat-typing-dot size-[4px] rounded-full bg-primary" style={{ "--d": `${i * 120}ms` } as React.CSSProperties} />)}
            </span>
          </span>
          <ChevronDown className="fx-chat-glyph-close absolute size-7" strokeWidth={2.25} aria-hidden />
        </span>
        {teaser && !open && <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-primary text-[11px] font-bold leading-none text-primary-foreground ring-2 ring-white" aria-hidden>1</span>}
        {/* Only shown when someone is in: a grey "away" dot reads as a fault, not a status */}
        {live && <span className="fx-chat-led absolute bottom-0.5 right-0.5 size-3.5 rounded-full bg-success-signal ring-2 ring-white" aria-hidden />}
      </button>
    </>
  );

  if (!open) return launcher;

  return (
    <>
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Chat assistant"
      data-closing={closing || undefined}
      tabIndex={-1}
      // Full-screen sheet on phones (dvh tracks the on-screen keyboard), floating panel from sm up.
      // Height follows the viewport so tall screens get a longer transcript and short ones never
      // overflow; width stays within a readable measure. Entrance: .fx-chat-panel (3D unfold from the
      // launcher corner, app/fx-3d.css); a plain fade under reduced motion.
      className={`fx-chat-panel fixed inset-0 z-50 flex h-[100dvh] flex-col overflow-hidden bg-card text-card-foreground caret-primary selection:bg-primary/15 sm:inset-auto sm:bottom-[6.25rem] sm:right-5 sm:h-[min(40rem,calc(100dvh-8rem))] sm:w-[min(25rem,calc(100vw-2.5rem))] sm:rounded-2xl sm:border sm:border-border sm:shadow-[0_24px_48px_-20px_oklch(0.2_0.02_260/0.35)] xl:w-[27rem]`}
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
          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button onClick={resetChat} aria-label="Start a new chat" title="Start a new chat" className={`-m-1 grid size-9 place-items-center rounded-sm text-secondary-foreground/80 transition-colors pointer-coarse:size-11 hover:bg-secondary-foreground/10 hover:text-secondary-foreground ${focus}`}>
                <RotateCw className="size-4" />
              </button>
            )}
            <button onClick={closePanel} aria-label="Close chat" className={`-m-1 grid size-9 place-items-center rounded-sm text-secondary-foreground/80 transition-colors pointer-coarse:size-11 hover:bg-secondary-foreground/10 hover:text-secondary-foreground ${focus}`}>
              <X className="size-5" />
            </button>
          </div>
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

        {messages.map((m, mi) =>
          m.role === "user" ? (
            <div key={m.id} className={`${mi < restoredCount.current ? "" : "fx-chat-msg-user"} ml-auto w-fit max-w-[85%] rounded-sm bg-secondary px-3 py-2 text-secondary-foreground`}>
              {m.parts.map((p, i) => {
                if (p.type === "text") return <span key={i} className="whitespace-pre-wrap break-words">{p.text}</span>;
                if (p.type === "file" && p.mediaType?.startsWith("image/"))
                  // eslint-disable-next-line @next/next/no-img-element -- a data URL from this chat
                  return <img key={i} src={p.url} alt="Photo you sent" className="mb-1.5 max-h-44 w-full rounded-sm object-cover" />;
                return null;
              })}
            </div>
          ) : (
            <div key={m.id} className={`${mi < restoredCount.current ? "" : "fx-chat-msg-bot"} mr-4 border-l border-accent pl-3 text-foreground`}>
              <div className="whitespace-pre-wrap break-words">
                {/* Text first, then any cards, so "the card below" reads true. */}
                {m.parts.map((p, i) => [p, i] as const).sort(([a], [b]) => Number(a.type !== "text") - Number(b.type !== "text")).map(([p, i]) => {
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
                  // Cards: contact details typed into these go to our own API, never to the AI model.
                  // toolCallId keys each card's "already sent" memory across page changes.
                  if (p.type === "tool-showRequestForm" && p.state === "output-available")
                    return <RequestCard key={i} cardId={p.toolCallId} prefill={p.input as RequestPrefill} />;
                  if (p.type === "tool-checkInspectionDue" && p.state === "output-available") {
                    const out = p.output as { service?: string; items?: { nextDue?: string }[] };
                    const inp = p.input as { serviceSlug: string; lastInspected: string };
                    if (out?.items?.some((x) => x.nextDue))
                      return <ReminderCard key={i} cardId={p.toolCallId} serviceSlug={inp.serviceSlug} lastInspected={inp.lastInspected} serviceName={out.service} />;
                  }
                  if (p.type === "tool-sortDeficiencies" && p.state === "output-available") {
                    const out = p.output as { items: Deficiency[]; deadline?: string };
                    return <DeficiencyCard key={i} cardId={p.toolCallId} items={out.items} deadline={out.deadline} />;
                  }
                  if ((p.type === "tool-sortDeficiencies" || p.type === "tool-checkInspectionDue") && p.state === "input-available")
                    return <span key={i} className="mb-1 block text-muted-foreground">Working it out…</span>;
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
        {showFollowUps && <AnswerFeedback messageId={messages[messages.length - 1].id} onRetry={() => regenerate()} />}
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
        className={`flex flex-wrap gap-2 border-t border-border bg-card p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] [@media(max-height:26rem)]:p-2`}
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        {/* The photo waiting to be sent, with a way to drop it */}
        {photo && (
          <div className="flex w-full items-center gap-3 border border-border bg-background p-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- a local object URL, not a served asset */}
            <img src={photo.url} alt="" className="size-12 shrink-0 object-cover" />
            <p className="min-w-0 flex-1 text-xs text-muted-foreground">
              Photo ready to send. Add a note if it helps, or just send it.
            </p>
            <button
              type="button"
              onClick={clearPhoto}
              aria-label="Remove photo"
              className={`grid size-8 shrink-0 place-items-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground ${focus}`}
            >
              <X className="size-4" />
            </button>
          </div>
        )}
        {photoError && <p className="w-full text-xs text-primary">{photoError}</p>}

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => pickPhoto(e.target.files?.[0])}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={!connected || busy}
          aria-label="Attach a photo"
          title="Attach a photo of the system"
          className={`grid shrink-0 place-items-center rounded-sm border border-border px-3 text-muted-foreground transition-colors pointer-coarse:min-w-11 hover:border-foreground/40 hover:text-foreground disabled:opacity-40 ${focus}`}
        >
          <ImagePlus className="size-4" />
        </button>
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
          disabled={busy ? false : (!input.trim() && !photo) || !connected}
          aria-label={busy ? "Stop generating" : "Send"}
          className={`grid shrink-0 place-items-center rounded-sm bg-primary px-3.5 text-primary-foreground transition duration-200 ${ease} pointer-coarse:min-w-11 hover:bg-primary/90 active:scale-95 disabled:opacity-40 disabled:active:scale-100 ${focus}`}
        >
          {busy ? <Square className="size-3.5 fill-current" /> : <Send className="size-4" />}
        </button>
      </form>
    </div>
      {launcher}
    </>
  );
}
