import * as React from "react";
import { Bell } from "lucide-react";
import { StatusChip } from "@/components/ui/status-chip";

/**
 * Hero radar illustration placeholder (inline SVG until /public/hero/hero-source.png
 * is provided) with a 12s rotating sweep and three aria-hidden sample chips.
 */
export function HeroRadarVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto flex w-full max-w-[320px] items-center justify-center py-6 sm:max-w-[380px] md:max-w-[440px] lg:py-4"
    >
      {/* Soft radial tint behind the radar */}
      <div
        className="pointer-events-none absolute inset-2 rounded-full opacity-65"
        style={{
          background:
            "radial-gradient(circle at center, var(--urgent-tint) 0%, transparent 70%)",
        }}
      />

      {/* Radar emblem + rotating sweep */}
      <div className="relative h-56 w-56 sm:h-68 sm:w-68 lg:h-80 lg:w-80">
        {/* Rotating radar sweep layer (12s linear loop, paused under prefers-reduced-motion) */}
        <svg
          className="absolute inset-0 h-full w-full animate-[spin_12s_linear_infinite]"
          style={{ transformOrigin: "51.17% 45.31%" }}
          viewBox="0 0 512 512"
          fill="none"
        >
          <defs>
            <linearGradient
              id="hero-radar-sweep"
              x1="262"
              y1="232"
              x2="408"
              y2="196"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#E85D3F" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#E85D3F" stopOpacity="0" />
            </linearGradient>
            <clipPath id="hero-sweep-clip">
              <path d="M 262 232 L 366 128 A 148 148 0 0 1 408 256 L 262 256 Z" />
            </clipPath>
          </defs>
          <circle
            cx="262"
            cy="232"
            r="148"
            fill="url(#hero-radar-sweep)"
            clipPath="url(#hero-sweep-clip)"
          />
          <line
            x1="262"
            y1="232"
            x2="356"
            y2="138"
            stroke="#E85D3F"
            strokeWidth="18"
            strokeLinecap="round"
          />
        </svg>

        {/* Static concentric arcs + parcel box */}
        <svg
          className="relative h-full w-full"
          viewBox="0 0 512 512"
          fill="none"
        >
          <path
            d="M 138 308 A 146 146 0 1 1 286 376"
            stroke="#24211F"
            strokeWidth="18"
            strokeLinecap="round"
          />
          <path
            d="M 164 252 A 102 102 0 0 1 334 162"
            stroke="#24211F"
            strokeWidth="16"
            strokeLinecap="round"
          />
          <path
            d="M 358 200 A 102 102 0 0 1 286 332"
            stroke="#24211F"
            strokeWidth="16"
            strokeLinecap="round"
          />
          <path
            d="M 206 218 A 58 58 0 0 1 284 178"
            stroke="#24211F"
            strokeWidth="14"
            strokeLinecap="round"
          />
          <path
            d="M 318 220 A 58 58 0 0 1 282 286"
            stroke="#24211F"
            strokeWidth="14"
            strokeLinecap="round"
          />
          <circle cx="262" cy="232" r="20" fill="#E85D3F" />

          {/* Isometric parcel box */}
          <g transform="translate(86, 224)">
            <path
              d="M 96 6 L 182 52 L 182 146 L 96 194 L 10 146 L 10 52 Z"
              fill="#FAF7F2"
              stroke="#FAF7F2"
              strokeWidth="16"
              strokeLinejoin="round"
            />
            <path
              d="M 96 10 L 178 54 L 96 98 L 14 54 Z"
              fill="#E85D3F"
              stroke="#FAF7F2"
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <path
              d="M 14 54 L 96 98 L 96 188 L 14 144 Z"
              fill="#E85D3F"
              stroke="#FAF7F2"
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <path
              d="M 178 54 L 96 98 L 96 188 L 178 144 Z"
              fill="#E85D3F"
              stroke="#FAF7F2"
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <path d="M 122 24 L 148 38 L 68 83 L 42 69 Z" fill="#F4D06F" />
            <path d="M 42 69 L 68 83 L 68 134 L 42 120 Z" fill="#F4D06F" />
            <path
              d="M 14 54 L 96 98 L 178 54 M 96 98 L 96 188"
              stroke="#FAF7F2"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </div>

      {/* Floating chip 1: Urgent return */}
      <div className="absolute left-0 top-1 flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] leading-4 text-[var(--text)] sm:px-3 sm:py-1.5 sm:text-caption">
        <StatusChip status="urgent" label="Urgent" className="px-2 py-0.5 text-[10px]" />
        <span className="font-medium">Smartphone · Return · 3 days left</span>
      </div>

      {/* Floating chip 2: Soon warranty */}
      <div className="absolute right-0 top-16 flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] leading-4 text-[var(--text)] sm:top-20 sm:px-3 sm:py-1.5 sm:text-caption">
        <StatusChip status="soon" label="Soon" className="px-2 py-0.5 text-[10px]" />
        <span className="font-medium">Laptop · Warranty · 12 days left</span>
      </div>

      {/* Floating chip 3: 9:00 AM reminder */}
      <div className="absolute bottom-1 left-2 right-2 mx-auto flex w-fit max-w-full items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] leading-4 text-[var(--text)] sm:px-3 sm:py-1.5 sm:text-caption">
        <Bell className="h-3.5 w-3.5 shrink-0 text-[var(--urgent)]" />
        <span className="truncate font-medium">
          Return window closes in 3 days · 9:00 AM
        </span>
      </div>
    </div>
  );
}
