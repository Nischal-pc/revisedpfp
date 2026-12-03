"use client";

import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icon";

export function ShareButton({
  title,
  text,
}: {
  title: string;
  text?: string;
}) {
  const handleShare = () => {
    if (typeof window !== "undefined" && navigator.share) {
      navigator.share({
        title,
        text,
        url: window.location.href,
      }).catch(() => {});
    } else if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      alert("Link copied to clipboard!");
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      className="h-8 gap-1.5 font-display text-xs font-semibold"
      onClick={handleShare}
    >
      <Icon icon={Share2} size={12} />
      Share Bulletin
    </Button>
  );
}
