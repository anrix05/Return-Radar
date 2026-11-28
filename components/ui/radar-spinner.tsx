import * as React from "react";
import { cn } from "@/lib/utils";

export interface RadarSpinnerProps {
  size?: "sm" | "md" | "lg";
  className?: string;
  label?: string;
}

const SIZE_MAP = {
  sm: 18,
  md: 40,
  lg: 72,
} as const;

export function RadarSpinner({
  size = "md",
  className,
  label,
}: RadarSpinnerProps) {
  const px = SIZE_MAP[size];
  const isSmall = size === "sm";

  return (
    <span
      role={label ? "status" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("inline-flex shrink-0 items-center justify-center", className)}
    >
      <svg
        viewBox="0 0 48 48"
        width={px}
        height={px}
        aria-hidden="true"
        className="text-current"
      >
        {/* Outer track + coral rotating arc */}
        <circle
          cx="24"
          cy="24"
          r="20"
          fill="none"
          stroke="currentColor"
          strokeOpacity={isSmall ? 0.25 : 0.15}
          strokeWidth={isSmall ? 6 : 3}
        />
        <circle
          cx="24"
          cy="24"
          r="20"
          fill="none"
          stroke="var(--urgent)"
          strokeWidth={isSmall ? 6 : 3}
          strokeLinecap="round"
          strokeDasharray="31 95"
          className="rr-spinner-outer"
        />

        {/* Inner counter-rotating ring (section & page sizes) */}
        {!isSmall && (
          <>
            <circle
              cx="24"
              cy="24"
              r="12"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.15"
              strokeWidth="3"
            />
            <circle
              cx="24"
              cy="24"
              r="12"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="19 56.4"
              className="rr-spinner-inner"
            />
          </>
        )}

        {/* Pulsing center dot */}
        <circle
          cx="24"
          cy="24"
          r={isSmall ? 5 : 3}
          fill="var(--urgent)"
          className="rr-spinner-dot"
        />
      </svg>
    </span>
  );
}
