import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { company } from "@/lib/site-data";

export interface LogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "full" | "icon-only";
  theme?: "light" | "dark" | "auto";
  className?: string;
  linkTo?: string;
}

const sizeConfig = {
  sm: {
    iconSize: "size-9",
    subtext: "text-xs tracking-[0.16em]",
    mainText: "text-xl font-bold tracking-[0.05em]",
    gap: "gap-2.5",
  },
  md: {
    iconSize: "size-11",
    subtext: "text-xs tracking-[0.18em]",
    mainText: "text-2xl font-bold tracking-[0.06em]",
    gap: "gap-3",
  },
  lg: {
    iconSize: "size-14",
    subtext: "text-xs tracking-[0.2em]",
    mainText: "text-3xl font-bold tracking-[0.06em]",
    gap: "gap-3.5",
  },
  xl: {
    iconSize: "size-20",
    subtext: "text-sm tracking-[0.22em]",
    mainText: "text-5xl font-bold tracking-[0.06em]",
    gap: "gap-4",
  },
};

export function Logo({
  size = "md",
  variant = "full",
  theme = "auto",
  className,
  linkTo = "/",
}: LogoProps) {
  const config = sizeConfig[size];

  // Theme text color mapping
  const primaryTextClass =
    theme === "dark"
      ? "text-secondary-foreground"
      : theme === "light"
        ? "text-secondary"
        : "text-foreground";

  const content = (
    <div className={cn("flex items-center", config.gap, "group select-none", className)}>
      <div
        className={cn(
          "relative shrink-0",
          config.iconSize,
        )}
      >
        <Image
          src={company.logo}
          alt={`${company.shortName} mark`}
          fill
          className="object-contain"
          priority
        />
      </div>

      {variant === "full" && (
        <span
          className={cn(
            "font-display text-[15px] font-bold leading-[1.1] tracking-[-0.01em]",
            primaryTextClass,
          )}
        >
          Fire Protection
          <br />
          Services <span className="text-primary">Canada</span>
        </span>
      )}
    </div>
  );

  if (linkTo) {
    return (
      <Link
        href={linkTo}
        className="inline-flex items-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        aria-label={`${company.name} home`}
      >
        {content}
      </Link>
    );
  }

  return content;
}
