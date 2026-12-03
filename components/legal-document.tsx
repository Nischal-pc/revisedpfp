
export type LegalSection = { title: string; body: (string | string[])[] };

/** Renders a legal page body (privacy, terms, accessibility) from plain sections. */
export function LegalDocument({
  sections,
  contact,
  lastUpdated,
}: {
  sections: LegalSection[];
  contact: { label: string; email: string; phone?: string };
  lastUpdated: string;
}) {
  return (
    <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 md:py-16">
      <div className="">

        <div className="space-y-8 text-sm leading-relaxed text-muted-foreground">
          {sections.map((section, idx) => (
            <div key={section.title} className={idx > 0 ? "border-t border-border/80 pt-6" : undefined}>
              <h2 className="font-display text-lg font-bold text-foreground">
                {section.title}
              </h2>
              {section.body.map((block, i) =>
                Array.isArray(block) ? (
                  <ul key={i} className="mt-2 list-disc space-y-1 pl-5">
                    {block.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p key={i} className="mt-2">
                    {block}
                  </p>
                ),
              )}
            </div>
          ))}

          <div className="border-t border-border/80 pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <span className="font-display text-xs text-accent font-semibold">
                {contact.label}
              </span>
              <p className="mt-1 text-foreground">
                <a href={`mailto:${contact.email}`} className="text-primary hover:underline">
                  {contact.email}
                </a>
                {contact.phone && <>, {contact.phone}</>}
              </p>
            </div>
            <span className="text-xs text-muted-foreground">Last updated: {lastUpdated}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
