import * as React from "react";
import { cn } from "@/lib/utils";

export interface ReturnRadarLogoProps {
  variant?: "mark" | "lockup";
  size?: number;
  className?: string;
}

export function ReturnRadarLogo({
  variant = "mark",
  size = 32,
  className,
}: ReturnRadarLogoProps) {
  const sweepId = React.useId();
  const clipId = React.useId();

  const mark = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient
          id={sweepId}
          x1="256"
          y1="256"
          x2="410"
          y2="210"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#E85D3F" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#E85D3F" stopOpacity="0" />
        </linearGradient>
        <clipPath id={clipId}>
          <path d="M 262 232 L 366 128 A 148 148 0 0 1 408 256 L 262 256 Z" />
        </clipPath>
      </defs>

      <circle
        cx="262"
        cy="232"
        r="148"
        fill={`url(#${sweepId})`}
        clipPath={`url(#${clipId})`}
      />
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
      <line
        x1="262"
        y1="232"
        x2="356"
        y2="138"
        stroke="#E85D3F"
        strokeWidth="20"
        strokeLinecap="round"
      />
      <circle cx="262" cy="232" r="20" fill="#E85D3F" />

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
  );

  if (variant === "mark") {
    return (
      <span className={cn("inline-flex items-center gap-2", className)}>
        {mark}
        <span className="text-title font-bold tracking-tight">
          <span className="text-[var(--text)]">Return</span>
          <span className="text-[var(--urgent)]">Radar</span>
        </span>
      </span>
    );
  }

  return (
    <div className={cn("inline-flex flex-col items-center text-center", className)}>
      {mark}
      <div className="mt-2 text-heading font-bold tracking-tight">
        <span className="text-[var(--text)]">Return</span>
        <span className="text-[var(--urgent)]">Radar</span>
      </div>
      <p className="mt-1 text-caption text-[var(--text-muted)]">
        Track. Be Notified. Stay Covered.
      </p>
    </div>
  );
}

