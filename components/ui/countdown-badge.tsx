import * as React from "react";
import { cn } from "@/lib/utils";

export interface CountdownBadgeProps {
  daysLeft: number;
  className?: string;
}

export function CountdownBadge({ daysLeft, className }: CountdownBadgeProps) {
  const isUrgent = daysLeft >= 0 && daysLeft <= 3;
  const isExpired = daysLeft < 0;

  let numberText = `${daysLeft}`;
  let unitText = daysLeft === 1 ? "day left" : "days left";

  if (daysLeft === 0) {
    numberText = "0";
    unitText = "due today";
  } else if (isExpired) {
    numberText = `${Math.abs(daysLeft)}`;
    unitText = Math.abs(daysLeft) === 1 ? "day ago" : "days ago";
  }

  return (
    <div
      className={cn("flex shrink-0 flex-col items-end text-right", className)}
      aria-label={
        isExpired
          ? `Expired ${Math.abs(daysLeft)} ${Math.abs(daysLeft) === 1 ? "day" : "days"} ago`
          : daysLeft === 0
          ? "Due today"
          : `${daysLeft} ${daysLeft === 1 ? "day" : "days"} left`
      }
    >
      <span
        className={cn(
          "text-[40px] leading-[44px] font-bold tabular-nums tracking-tight",
          isUrgent ? "text-[var(--urgent)]" : "text-[var(--text)]",
          isExpired && "text-[var(--text-muted)]"
        )}
      >
        {numberText}
      </span>
      <span className="text-caption text-[var(--text-muted)]">{unitText}</span>
    </div>
  );
}

