import * as React from "react";
import { cn } from "@/lib/utils";

export type UrgencyStatus = "urgent" | "soon" | "safe" | "expired" | "done";

const statusConfig: Record<
  UrgencyStatus,
  { label: string; style: string; dot: string }
> = {
  urgent: {
    label: "Urgent",
    style: "border-[var(--urgent)]/40 bg-[var(--urgent-tint)]",
    dot: "bg-[var(--urgent)]",
  },
  soon: {
    label: "Soon",
    style: "border-[var(--soon)]/70 bg-[var(--soon-tint)]",
    dot: "bg-[var(--soon)]",
  },
  safe: {
    label: "Safe",
    style: "border-[var(--safe)]/35 bg-[var(--safe-tint)]",
    dot: "bg-[var(--safe)]",
  },
  expired: {
    label: "Expired",
    style: "border-[var(--border)] bg-[var(--bg)]",
    dot: "bg-[var(--text-muted)]",
  },
  done: {
    label: "Done",
    style: "border-[var(--safe)]/35 bg-[var(--safe-tint)]",
    dot: "bg-[var(--safe)]",
  },
};

export interface StatusChipProps {
  status: UrgencyStatus;
  className?: string;
}

export function StatusChip({ status, className }: StatusChipProps) {
  const cfg = statusConfig[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[11px] leading-[16px] font-semibold tracking-[0.04em] uppercase text-[var(--text)]",
        cfg.style,
        className
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 shrink-0 rounded-full",
          cfg.dot,
          status === "urgent" && "animate-pulse"
        )}
        aria-hidden="true"
      />
      <span>{cfg.label}</span>
    </span>
  );
}
