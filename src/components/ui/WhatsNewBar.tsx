// src/components/ui/WhatsNewBar.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  FlaskConical,
  MapPin,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

interface ReleaseHighlight {
  id: string;
  tag: string;
  headline: string;
  detail: string;
  whereLabel: string;
  href: string;
  icon: typeof MapPin;
}

const HIGHLIGHTS: ReleaseHighlight[] = [
  {
    id: "universal-map",
    tag: "v1.1 • Map",
    headline: "Universal Street Map, Satellite View & Municipal Authority Routing",
    detail:
      "Drop a draggable pin or search any street across India with live reverse-geocoding and automatic GVMC / GHMC / BBMP / GCC / BMC / MCD authority matching.",
    whereLabel: "Try on New Report",
    href: "/reports/new",
    icon: MapPin,
  },
  {
    id: "intake-guard",
    tag: "v1.1 • AI Guard",
    headline: "Upload-Time Multi-Signal Gatekeeper Blocks Non-Civic & Fake Photos",
    detail:
      "Screens uploads before storage to reject e-commerce product shots, screenshots, duplicate photos, and strong AI-generated renders.",
    whereLabel: "Test Upload Guard",
    href: "/reports/new",
    icon: ShieldCheck,
  },
  {
    id: "camera-ux",
    tag: "v1.1 • Mobile UX",
    headline: "Direct Mobile Camera Capture, Drag-and-Drop & Delete/Re-upload",
    detail:
      "Snap outdoor street photos directly from mobile rear cameras, preview before saving, and delete or replace Before/After evidence anytime.",
    whereLabel: "Open Workspace",
    href: "/reports",
    icon: Camera,
  },
  {
    id: "judge-demo",
    tag: "v1.0 • Sandbox",
    headline: "Zero-Login 3-Case Judge Sandbox (Improved, Mismatched & Ambiguous)",
    detail:
      "Explore controlled AI abstention, Zod anti-hallucination locks, and citizen dispute workflows in one click with no sign-up required.",
    whereLabel: "Open /demo",
    href: "/demo",
    icon: FlaskConical,
  },
];

export function WhatsNewBar({ compact = false }: { compact?: boolean }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [paused, setPaused] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (paused || expanded || dismissed) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % HIGHLIGHTS.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [paused, expanded, dismissed]);

  if (dismissed) return null;

  const current = HIGHLIGHTS[activeIdx];
  const CurrentIcon = current.icon;

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="bg-slate-950 text-slate-100 border-b border-slate-800 print:hidden"
    >
      <div className={`${compact ? "max-w-4xl" : "max-w-5xl"} mx-auto px-4 py-2`}>
        {/* Compact Scroller Row */}
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-600 text-white font-semibold text-[11px] shrink-0">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              What&apos;s New
            </span>

            <span className="hidden sm:inline-block font-mono text-[11px] text-amber-300 shrink-0">
              {current.tag}
            </span>

            <Link
              href={current.href}
              className="truncate font-medium text-slate-100 hover:text-blue-300 transition-colors"
              title={current.headline}
            >
              {current.headline}
            </Link>

            <Link
              href={current.href}
              className="hidden md:inline-flex items-center gap-1 text-[11px] font-semibold text-blue-300 hover:text-blue-200 shrink-0 ml-1"
            >
              {current.whereLabel} <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() =>
                setActiveIdx((prev) => (prev - 1 + HIGHLIGHTS.length) % HIGHLIGHTS.length)
              }
              aria-label="Previous update"
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveIdx((prev) => (prev + 1) % HIGHLIGHTS.length)}
              aria-label="Next update"
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 text-slate-200 hover:bg-slate-700 font-semibold text-[11px]"
            >
              All Updates
              {expanded ? (
                <ChevronUp className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Dismiss updates bar"
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Expandable Judge / User Changelog Guide */}
        {expanded && (
          <div className="mt-3 mb-1.5 pt-3 border-t border-slate-800 grid sm:grid-cols-2 gap-2.5">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setExpanded(false)}
                  className="group rounded-xl border border-slate-800 bg-slate-900/90 hover:border-blue-500/70 p-3 flex items-start gap-3 transition-colors"
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center shrink-0 text-blue-400">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-semibold uppercase text-amber-300">
                        {item.tag}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-blue-300 group-hover:translate-x-0.5 transition-transform">
                        {item.whereLabel} <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-white leading-snug">{item.headline}</p>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{item.detail}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Screen-reader live indicator icon reference */}
        <span className="sr-only">
          <CurrentIcon /> {current.headline}
        </span>
      </div>
    </div>
  );
}