import * as React from "react";
import { Bell, Radar, ShieldCheck } from "lucide-react";

/**
 * Hero radar illustration placeholder (inline SVG until /public/hero/hero-radar.png
 * is provided) with a 12s rotating sweep and three aria-hidden floating cards.
 */
export function HeroRadarVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto flex w-full max-w-[343px] flex-col items-center gap-4 sm:block sm:max-w-[500px] sm:py-10 lg:max-w-[560px]"
    >
      {/* Soft radial tint behind the radar */}
      <div
        className="pointer-events-none absolute inset-4 rounded-full opacity-60"
        style={{
          background:
            "radial-gradient(circle at center, var(--urgent-tint) 0%, transparent 70%)",
        }}
      />

      {/* Radar emblem + rotating sweep (340px wide at 1440px) */}
      <div className="relative mx-auto h-52 w-52 sm:h-60 sm:w-60 md:h-[210px] md:w-[210px] md:-translate-x-8 lg:h-[340px] lg:w-[340px] lg:-translate-x-4">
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

      {/* Floating cards: stacked in one column below at 375px, anchored around the box on sm+ */}
      <div className="flex w-full flex-col gap-2 sm:contents">
        {/* Chip 1: Track returns (top-left) */}
        <div className="flex items-center gap-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-[0_4px_16px_rgba(36,33,31,0.06)] sm:absolute sm:left-0 sm:top-2 sm:w-fit">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--urgent-tint)] text-[var(--urgent)]">
            <Radar className="h-4 w-4" />
          </span>
          <span className="text-[13px] font-semibold leading-[16px] text-[var(--text)]">
            <span className="block">Track</span>
            <span className="block">returns</span>
          </span>
        </div>

        {/* Chip 2: Check warranty (right) */}
        <div className="flex items-center gap-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-[0_4px_16px_rgba(36,33,31,0.06)] sm:absolute sm:right-0 sm:top-1/2 sm:w-fit sm:-translate-y-1/2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--safe-tint)] text-[var(--safe)]">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <span className="text-[13px] font-semibold leading-[16px] text-[var(--text)]">
            <span className="block">Check</span>
            <span className="block">warranty</span>
          </span>
        </div>

        {/* Chip 3: Get reminders (bottom-left) */}
        <div className="flex items-center gap-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-[0_4px_16px_rgba(36,33,31,0.06)] sm:absolute sm:bottom-2 sm:left-0 sm:w-fit">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--soon-tint)] text-[var(--soon)]">
            <Bell className="h-4 w-4" />
          </span>
          <span className="text-[13px] font-semibold leading-[16px] text-[var(--text)]">
            <span className="block">Get</span>
            <span className="block">reminders</span>
          </span>
        </div>
      </div>
    </div>
  );
}
