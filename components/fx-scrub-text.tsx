/**
 * Apple-style statement: each word starts dim and lights up as it scrolls into the reading zone.
 * Pure CSS (see .fx-word in app/fx-3d.css); without scroll-timeline support the text is simply solid.
 * Words are inline-block (scroll timelines need a box), so the spaces sit between the spans.
 */
export function ScrubText({ text, className }: { text: string; className?: string }) {
  const words = text.split(" ");
  return (
    <p className={className}>
      {words.map((w, i) => (
        <span key={i}>
          <span className="fx-word inline-block">{w}</span>
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </p>
  );
}
