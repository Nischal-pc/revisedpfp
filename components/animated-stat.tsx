"use client";

import { useEffect, useRef, useState } from "react";

function parseValue(value: string): { number: number; prefix: string; suffix: string } | null {
  // Match patterns like "1,200+", "20+", "98%", "< 45", "$5M"
  const match = value.match(/^([<$]?\s*)([\d,]+)(.*)$/);
  if (!match) return null;
  const number = parseInt(match[2].replace(/,/g, ""), 10);
  if (isNaN(number)) return null;
  return {
    prefix: match[1],
    number,
    suffix: match[3],
  };
}

function formatNumber(n: number, originalValue: string): string {
  // Preserve comma formatting if original had it
  if (originalValue.includes(",")) {
    return n.toLocaleString("en-CA");
  }
  return String(n);
}

export function AnimatedStat({ value, className }: { value: string; className?: string }) {
  const parsed = parseValue(value);
  const [displayed, setDisplayed] = useState(parsed ? 0 : null);
  const ref = useRef<HTMLSpanElement>(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (!parsed || hasAnimated.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true;
          observer.disconnect();

          const start = Date.now();
          const duration = 1400;
          const target = parsed.number;

          const tick = () => {
            const elapsed = Date.now() - start;
            const progress = Math.min(elapsed / duration, 1);
            // Ease-out cubic
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = Math.round(eased * target);
            setDisplayed(current);
            if (progress < 1) requestAnimationFrame(tick);
          };

          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.4 }
    );

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [parsed]);

  if (!parsed || displayed === null) {
    return <span className={className}>{value}</span>;
  }

  return (
    <span ref={ref} className={className} aria-label={value}>
      {parsed.prefix}
      {formatNumber(displayed, value)}
      {parsed.suffix}
    </span>
  );
}
