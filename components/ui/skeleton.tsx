import * as React from "react";
import { cn } from "@/lib/utils";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  label?: string;
}

export function Skeleton({
  className,
  label = "Loading",
  ...props
}: SkeletonProps) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn(
        "animate-pulse rounded-[10px] bg-[var(--border)]/60",
        className
      )}
      {...props}
    />
  );
}

