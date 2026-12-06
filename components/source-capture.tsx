"use client";

import { useEffect } from "react";
import { captureSource } from "@/lib/source";

/** Records how the visit began (referrer, campaign tags) so a request can say where it came from. */
export function SourceCapture() {
  useEffect(() => captureSource(), []);
  return null;
}
