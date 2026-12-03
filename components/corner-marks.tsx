import { cn } from "@/lib/utils";

export function CornerMarks({
  className,
  inset = false,
}: {
  className?: string;
  inset?: boolean;
}) {
  const p = inset ? "p-1.5" : "p-0";
  return (
    <div
      className={cn("pointer-events-none absolute inset-0 select-none", p, className)}
      aria-hidden="true"
    >
      <span className="absolute left-1.5 top-1.5 size-2 border-l border-t border-current opacity-60" />
      <span className="absolute right-1.5 top-1.5 size-2 border-r border-t border-current opacity-60" />
      <span className="absolute bottom-1.5 left-1.5 size-2 border-b border-l border-current opacity-60" />
      <span className="absolute bottom-1.5 right-1.5 size-2 border-b border-r border-current opacity-60" />
    </div>
  );
}
