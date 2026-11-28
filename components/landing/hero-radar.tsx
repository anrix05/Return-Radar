import * as React from "react";
import Image from "next/image";
import { Bell, Radar, ShieldCheck } from "lucide-react";

/**
 * Hero 3D package-and-radar illustration served as WebP via next/image
 * with three aria-hidden floating cards.
 */
export function HeroRadarVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto flex w-full max-w-[343px] flex-col items-center gap-3 sm:block sm:max-w-[500px] sm:py-6 lg:max-w-[580px]"
    >
      {/* 3D package & concentric radar illustration (~15% larger: 440px at 1440px) */}
      <div className="relative mx-auto w-[300px] sm:w-[340px] md:w-[265px] md:-translate-x-4 lg:w-[440px] lg:-translate-x-4">
        <Image
          src="/hero/hero-radar.webp"
          alt=""
          width={1200}
          height={1200}
          priority
          sizes="(min-width: 1024px) 440px, (min-width: 768px) 265px, 340px"
          className="h-auto w-full select-none"
          style={{
            maskImage:
              "radial-gradient(circle at 50% 54%, black 36%, transparent 69%)",
            WebkitMaskImage:
              "radial-gradient(circle at 50% 54%, black 36%, transparent 69%)",
          }}
        />
      </div>

      {/* Floating cards: stacked in one column below at 375px, anchored closer to the box on sm+ */}
      <div className="flex w-full flex-col gap-2 sm:contents">
        {/* Chip 1: Track returns (top-left) */}
        <div className="flex items-center gap-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-[0_4px_16px_rgba(36,33,31,0.06)] sm:absolute sm:left-3 sm:top-6 sm:w-fit lg:left-6 lg:top-12">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--urgent-tint)] text-[var(--urgent)]">
            <Radar className="h-4 w-4" />
          </span>
          <span className="text-[13px] font-semibold leading-[16px] text-[var(--text)]">
            <span className="block">Track</span>
            <span className="block">returns</span>
          </span>
        </div>

        {/* Chip 2: Check warranty (right) */}
        <div className="flex items-center gap-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-[0_4px_16px_rgba(36,33,31,0.06)] sm:absolute sm:right-1 sm:top-1/2 sm:w-fit sm:-translate-y-1/2 lg:right-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--safe-tint)] text-[var(--safe)]">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <span className="text-[13px] font-semibold leading-[16px] text-[var(--text)]">
            <span className="block">Check</span>
            <span className="block">warranty</span>
          </span>
        </div>

        {/* Chip 3: Get reminders (bottom-left) */}
        <div className="flex items-center gap-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-[0_4px_16px_rgba(36,33,31,0.06)] sm:absolute sm:bottom-6 sm:left-3 sm:w-fit lg:bottom-12 lg:left-6">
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
