import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type Crumb = { label: string; href?: string };

export function Breadcrumbs({ items, light }: { items: Crumb[]; light?: boolean }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol
        className={cn(
          "flex flex-wrap items-center gap-1 text-sm",
          light ? "text-secondary-foreground/70" : "text-muted-foreground",
        )}
      >
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-1">
            {item.href ? (
              <Link href={item.href} className="transition-colors hover:text-primary">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className={light ? "text-secondary-foreground" : "text-foreground"}>
                {item.label}
              </span>
            )}
            {i < items.length - 1 && <ChevronRight className="size-3.5 opacity-50" aria-hidden="true" />}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * Inner-page header. Light surface, left aligned, one optional plain-text kicker.
 * The `eyebrow` prop is kept for compatibility and rendered as a quiet kicker line.
 */
export function PageHero({
  eyebrow,
  title,
  description,
  crumbs,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  crumbs?: Crumb[];
  children?: React.ReactNode;
}) {
  return (
    <section className="border-b border-border bg-muted/50">
      <div className="mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 md:pb-16 md:pt-12 lg:px-8">
        {crumbs && <Breadcrumbs items={crumbs} />}

        {eyebrow && <p className="mt-8 text-sm font-medium text-primary">{eyebrow}</p>}

        <h1
          className={cn(
            "fx-title-in max-w-3xl font-display text-4xl font-bold leading-[1.05] text-foreground md:text-5xl",
            eyebrow ? "mt-3" : "mt-8",
          )}
        >
          {title}
        </h1>

        {description && (
          <p className="mt-5 max-w-[62ch] text-lg leading-relaxed text-muted-foreground">{description}</p>
        )}

        {children && <div className="mt-8">{children}</div>}
      </div>
    </section>
  );
}
