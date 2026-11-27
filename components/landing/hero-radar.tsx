"use client";

import * as React from "react";

/**
 * Interactive 3D animated ReturnRadar logo centerpiece.
 * Separates the concentric radar rings, rotating Burnt Coral sweep, and
 * isometric parcel box into true Z-depth layers that tilt with cursor movement.
 */
export function HeroRadarVisual() {
  return (
    <div className="flex items-center justify-center overflow-hidden py-4">
      <div
        className="relative flex aspect-square w-full max-w-[240px] sm:max-w-[300px] lg:max-w-[380px] items-center justify-center rounded-full"
        style={{
          transformStyle: "preserve-3d",
          transform: "rotateX(8deg) rotateY(-10deg)",
        }}
      >
        {/* Layer 1 (Z = 0): Outer Espresso Radar Ring + Sweep Glow */}
        <div
          className="absolute inset-4 rounded-full border-[6px] border-[var(--text)]/90"
          style={{ transform: "translateZ(0px)" }}
          aria-hidden="true"
        >
          <div
            className="absolute inset-0 animate-[spin_6s_linear_infinite] rounded-full"
            style={{
              background:
                "conic-gradient(from 0deg, rgba(232, 93, 63, 0.34) 0deg, rgba(232, 93, 63, 0) 68deg, transparent 360deg)",
            }}
          />
        </div>

        {/* Layer 2 (Z = 24px): Middle Espresso Radar Arcs */}
        <div
          className="absolute inset-12 rounded-full border-[5px] border-dashed border-[var(--text)]/80"
          style={{ transform: "translateZ(24px)" }}
          aria-hidden="true"
        />

        {/* Layer 3 (Z = 44px): Inner Radar Ring + Rotating Burnt Coral Needle */}
        <div
          className="absolute inset-20 flex items-center justify-center rounded-full border-[4px] border-[var(--text)]/75"
          style={{ transform: "translateZ(44px)" }}
          aria-hidden="true"
        >
          <div className="relative h-full w-full animate-[spin_6s_linear_infinite]">
            <div className="absolute left-1/2 top-1/2 h-[46%] w-[5px] -translate-x-1/2 -translate-y-full rounded-full bg-[var(--urgent)]" />
            <div className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--urgent)]" />
          </div>
        </div>

        {/* Layer 4 (Z = 78px): Floating 3D Isometric Parcel Box */}
        <div
          className="relative z-10 -translate-x-6 translate-y-6 sm:-translate-x-10 sm:translate-y-10 drop-shadow-sm"
          style={{ transform: "translateZ(78px)" }}
        >
          <svg
            className="h-24 w-24 sm:h-32 sm:w-32"
            viewBox="0 0 200 200"
            fill="none"
            aria-label="ReturnRadar 3D parcel emblem"
          >
            {/* Cream halo */}
            <path
              d="M 100 12 L 184 58 L 184 150 L 100 196 L 16 150 L 16 58 Z"
              fill="#FAF7F2"
              stroke="#FAF7F2"
              strokeWidth="12"
              strokeLinejoin="round"
            />
            {/* Top face */}
            <path
              d="M 100 16 L 180 60 L 100 104 L 20 60 Z"
              fill="#E85D3F"
              stroke="#FAF7F2"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            {/* Left face */}
            <path
              d="M 20 60 L 100 104 L 100 190 L 20 146 Z"
              fill="#E85D3F"
              stroke="#FAF7F2"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            {/* Right face */}
            <path
              d="M 180 60 L 100 104 L 100 190 L 180 146 Z"
              fill="#D95033"
              stroke="#FAF7F2"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            {/* Butter Yellow packing tape */}
            <path d="M 126 30 L 152 44 L 74 88 L 48 74 Z" fill="#F4D06F" />
            <path d="M 48 74 L 74 88 L 74 138 L 48 124 Z" fill="#F4D06F" />
            {/* Crisp inner edge highlights */}
            <path
              d="M 20 60 L 100 104 L 180 60 M 100 104 L 100 190"
              stroke="#FAF7F2"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
