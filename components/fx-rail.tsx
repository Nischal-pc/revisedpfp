"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Apple-style sideways gallery: native scroll-snap row with previous/next buttons and
 * left/right arrow keys. Cards are rendered on the server and passed in as children.
 */
export function FxRail({ children, label }: { children: React.ReactNode; label: string }) {
  const track = useRef<HTMLDivElement>(null);

  const go = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>(":scope > *");
    const step = card ? card.offsetWidth + 20 : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  return (
    <div>
      <div
        ref={track}
        role="region"
        aria-label={label}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
        className="fx-rail flex snap-x snap-mandatory gap-5 overflow-x-auto pb-6"
      >
        {children}
      </div>
      <div className="fx-rail-pad mt-2 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Previous"
          className="flex size-11 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:border-foreground/40 active:scale-95"
        >
          <ChevronLeft className="size-5" />
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Next"
          className="flex size-11 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:border-foreground/40 active:scale-95"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>
    </div>
  );
}
