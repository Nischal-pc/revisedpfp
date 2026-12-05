"use client";

import { useEffect } from "react";

/**
 * Pointer tilt for any element with the `fx-tilt` class.
 *
 * One delegated listener for the whole page (not one per card), throttled to the display's frame
 * rate, writing CSS variables only. React never re-renders. Skipped entirely on touch screens and for
 * visitors who prefer reduced motion. See app/fx-3d.css for the styles it drives.
 */
const MAX_TILT = 7; // degrees

export function FxTilt() {
  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reduceMotion.matches) return;

    let active: HTMLElement | null = null;
    let frame = 0;
    let lastX = 0;
    let lastY = 0;

    const reset = (el: HTMLElement) => {
      el.removeAttribute("data-tilting");
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    };

    const paint = () => {
      frame = 0;
      if (!active) return;
      const r = active.getBoundingClientRect();
      const px = (lastX - r.left) / r.width; // 0..1
      const py = (lastY - r.top) / r.height;
      active.style.setProperty("--ry", `${((px - 0.5) * 2 * MAX_TILT).toFixed(2)}deg`);
      active.style.setProperty("--rx", `${((0.5 - py) * 2 * MAX_TILT).toFixed(2)}deg`);
      active.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      active.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    };

    const onMove = (e: PointerEvent) => {
      const target = (e.target as Element | null)?.closest<HTMLElement>(".fx-tilt") ?? null;
      if (target !== active) {
        if (active) reset(active);
        active = target;
        active?.setAttribute("data-tilting", "");
      }
      if (!active) return;
      lastX = e.clientX;
      lastY = e.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const onLeave = () => {
      if (active) reset(active);
      active = null;
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      if (frame) cancelAnimationFrame(frame);
      if (active) reset(active);
    };
  }, []);

  return null;
}
