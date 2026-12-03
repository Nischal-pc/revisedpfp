"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  BellRing,
  Droplets,
  Flame,
  FireExtinguisher,
  ArrowRight,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { CornerMarks } from "@/components/corner-marks";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icon";

const telemetrySystems = [
  {
    id: "alarm",
    name: "Fire Alarms",
    code: "CAN/ULC-S536",
    icon: BellRing,
    status: "100% NOMINAL",
    sla: "< 35 Min",
    interval: "Annual / Monthly",
    auditScore: "Zero Deficiencies",
    protocol: "Full 100% device sensitivity & audible strobe verification",
  },
  {
    id: "sprinkler",
    name: "Sprinklers",
    code: "NFPA 25 / AFC",
    icon: Droplets,
    status: "PRESSURE VERIFIED",
    sla: "< 40 Min",
    interval: "Quarterly / Annual",
    auditScore: "Flow Certified",
    protocol: "Main drain trip tests, backflow certification, static PSI checks",
  },
  {
    id: "extinguisher",
    name: "Extinguishers",
    code: "NFPA 10 / NFCC",
    icon: FireExtinguisher,
    status: "TAGGED & LOGGED",
    sla: "< 45 Min",
    interval: "Annual Physical Tag",
    auditScore: "100% Certified",
    protocol: "Hydrostatic retest, nozzle clearance, tamper seal inspection",
  },
  {
    id: "suppression",
    name: "Kitchen Systems",
    code: "NFPA 96 / 17A",
    icon: Flame,
    status: "NOZZLE ALIGNED",
    sla: "< 30 Min",
    interval: "Semi-Annual Mandatory",
    auditScore: "AHJ Approved",
    protocol: "Fusible link replacement, gas shutoff valve trip calibration",
  },
];

export function HeroTelemetryConsole() {
  const [activeTab, setActiveTab] = useState(0);
  const current = telemetrySystems[activeTab];

  return (
    <div className="relative border border-secondary-foreground/15 bg-secondary/90 p-6 md:p-8 backdrop-blur-md overflow-hidden shadow-xl">
      <div className="scan-lines absolute inset-0 opacity-35 pointer-events-none" aria-hidden="true" />
      <CornerMarks className="text-accent/60" inset />

      {/* Header bar */}
      <div className="relative flex items-center justify-between border-b border-secondary-foreground/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-mono text-xs uppercase tracking-wider text-accent font-semibold">
              Live Operations Dispatch
            </span>
          </div>
          <h2 className="mt-1 font-display text-lg font-bold tracking-tight text-secondary-foreground">
            System Telemetry &amp; AHJ Status
          </h2>
        </div>
        <span className="inline-flex items-center gap-1.5 border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-mono font-semibold uppercase text-emerald-400">
          ONLINE // 4 PROVINCES
        </span>
      </div>

      {/* Interactive System Tabs */}
      <div className="relative mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {telemetrySystems.map((sys, idx) => {
          const isActive = idx === activeTab;
          return (
            <button
              key={sys.id}
              onClick={() => setActiveTab(idx)}
              type="button"
              className={`flex items-center gap-1.5 px-2.5 py-2 text-left transition-all border text-xs font-display uppercase tracking-wider cursor-pointer ${
                isActive
                  ? "border-primary bg-primary text-primary-foreground font-semibold shadow-xs"
                  : "border-secondary-foreground/15 bg-secondary-foreground/5 text-secondary-foreground/75 hover:bg-secondary-foreground/10 hover:text-secondary-foreground"
              }`}
            >
              <sys.icon className={`size-3.5 shrink-0 ${isActive ? "text-primary-foreground" : "text-accent"}`} />
              <span className="truncate">{sys.name}</span>
            </button>
          );
        })}
      </div>

      {/* Telemetry Metrics Panel */}
      <div className="relative mt-5 space-y-4 border border-secondary-foreground/10 bg-secondary-foreground/5 p-4 rounded-[1px]">
        <div className="flex items-center justify-between border-b border-secondary-foreground/10 pb-2.5">
          <div>
            <span className="font-mono text-xs text-accent uppercase font-semibold block">
              Standard Specification
            </span>
            <span className="font-display text-sm font-bold uppercase tracking-wider text-secondary-foreground">
              {current.code}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-300">
            <CheckCircle2 size={12} />
            {current.status}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-secondary-foreground/60 font-sans block">Emergency Dispatch SLA</span>
            <span className="font-mono text-sm font-semibold text-emerald-400 mt-0.5 block">{current.sla}</span>
          </div>
          <div>
            <span className="text-secondary-foreground/60 font-sans block">Mandated Frequency</span>
            <span className="font-display font-medium uppercase tracking-wider text-secondary-foreground mt-0.5 block">{current.interval}</span>
          </div>
        </div>

        <div className="border-t border-secondary-foreground/10 pt-2.5">
          <span className="text-xs text-secondary-foreground/75 leading-relaxed block font-sans">
            <strong className="text-secondary-foreground font-semibold">Protocol:</strong> {current.protocol}
          </span>
        </div>
      </div>

      {/* Live Operational Counters */}
      <div className="relative mt-4 grid grid-cols-2 gap-3">
        <div className="border border-secondary-foreground/10 bg-secondary-foreground/5 p-3">
          <span className="font-mono text-xl font-bold text-accent block">143</span>
          <span className="font-display text-xs uppercase tracking-wider text-secondary-foreground/60">Inspections Today</span>
        </div>
        <div className="border border-secondary-foreground/10 bg-secondary-foreground/5 p-3">
          <span className="font-mono text-xl font-bold text-primary block">24/7</span>
          <span className="font-display text-xs uppercase tracking-wider text-secondary-foreground/60">Emergency Dispatch</span>
        </div>
      </div>

      {/* Action Button */}
      <div className="relative mt-4">
        <Button asChild size="sm" className="w-full bg-primary text-primary-foreground font-display uppercase tracking-wider font-semibold hover:bg-primary/90 shadow-sm">
          <Link href="/contact">
            Request {current.name} Service
            <Icon icon={ArrowRight} size={14} className="ml-1.5" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
