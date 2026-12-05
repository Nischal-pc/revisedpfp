"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export type TourItem = {
  slug: string;
  name: string;
  hero: string;
  overview: string;
  image: string;
  intervals: string[];
};

/**
 * Apple-style "closer look": the photo stays pinned on the left while the descriptions scroll past
 * on the right, and the photo changes to match whichever description is in the middle of the screen.
 * One IntersectionObserver, no scroll listeners. On phones each block simply shows its own photo.
 */
export function FeatureTour({ items }: { items: TourItem[] }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="fx-tour grid gap-10 lg:grid-cols-2 lg:gap-16">
      {/* Pinned stage (desktop) */}
      <div className="hidden lg:block">
        <div className="fx-tour-stage sticky top-[calc(68px+6vh)] h-[76vh] overflow-hidden rounded-[22px] bg-muted">
          {items.map((item, i) => (
            <div
              key={item.slug}
              className="fx-tour-frame absolute inset-0"
              data-active={i === active ? "" : undefined}
              aria-hidden={i !== active}
            >
              <Image src={item.image} alt="" fill sizes="50vw" className="object-cover" />
            </div>
          ))}
          <div className="absolute bottom-5 left-5 flex gap-1.5" aria-hidden="true">
            {items.map((item, i) => (
              <span
                key={item.slug}
                className={`h-1.5 rounded-full transition-all duration-500 ${
                  i === active ? "w-8 bg-primary" : "w-1.5 bg-white/80"
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Scrolling descriptions */}
      <div>
        {items.map((item, i) => (
          <article
            key={item.slug}
            ref={(el) => {
              refs.current[i] = el;
            }}
            data-index={i}
            className={`fx-tour-step flex flex-col justify-center py-10 lg:min-h-[76vh] lg:py-0 ${
              i === active ? "lg:opacity-100" : "lg:opacity-35"
            }`}
          >
            <div className="relative mb-6 aspect-[4/3] overflow-hidden rounded-[18px] bg-muted lg:hidden">
              <Image src={item.image} alt="" fill sizes="100vw" className="object-cover" />
            </div>
            <h3 className="font-display text-3xl font-bold leading-tight text-foreground md:text-4xl">{item.name}</h3>
            <p className="mt-3 text-xl leading-snug text-foreground">{item.hero}</p>
            <p className="mt-4 max-w-[52ch] leading-relaxed text-muted-foreground">{item.overview}</p>
            {item.intervals.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-2">
                {item.intervals.map((iv) => (
                  <li key={iv} className="border border-border bg-background px-3 py-1.5 text-sm text-foreground">
                    {iv}
                  </li>
                ))}
              </ul>
            )}
            <Link
              href={`/services/${item.slug}`}
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              View service <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
