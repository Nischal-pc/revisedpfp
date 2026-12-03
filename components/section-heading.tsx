/**
 * Section heading: one headline, optional supporting line stacked underneath.
 * `stamp` / `eyebrow` / `index` are accepted for compatibility but no longer rendered:
 * the headline carries the section on its own.
 */
export function SectionHeading({
  title,
  description,
  align = "left",
}: {
  stamp?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "center" | "left";
  index?: number;
}) {
  const isCenter = align === "center";
  return (
    <div className={isCenter ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <h2 className="font-display text-3xl font-bold leading-tight text-foreground md:text-4xl">{title}</h2>
      {description && <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{description}</p>}
    </div>
  );
}
