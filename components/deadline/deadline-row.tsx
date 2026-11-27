import * as React from "react";
import { StatusChip, type UrgencyStatus } from "@/components/ui/status-chip";
import { formatShortDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export interface DeadlineRowProps {
  typeLabel: string;
  dueDate: string;
  daysLeft: number;
  status: UrgencyStatus;
  fromPreset?: boolean;
  className?: string;
  action?: React.ReactNode;
}

export function DeadlineRow({
  typeLabel,
  dueDate,
  daysLeft,
  status,
  fromPreset = false,
  className,
  action,
}: DeadlineRowProps) {
  const daysText =
    status === "done"
      ? "Completed"
      : daysLeft < 0
      ? `Expired ${Math.abs(daysLeft)}d ago`
      : daysLeft === 0
      ? "Due today"
      : `${daysLeft}d left`;

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-body font-semibold text-[var(--text)]">
            {typeLabel}
          </span>
          <StatusChip status={status} />
        </div>
        <p className="text-caption text-[var(--text-muted)]">
          Due {formatShortDate(dueDate)} · {daysText}
        </p>
        {fromPreset && (
          <p className="text-caption text-[var(--text-muted)]">
            Based on typical policy. Verify with the seller.
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

