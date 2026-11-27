"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ErrorState({
  title = "Something went wrong",
  description = "Could not load this data. Please try again.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  const router = useRouter();

  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3 rounded-[12px] border border-[var(--urgent)] bg-[var(--urgent-tint)] px-6 py-8 text-center"
    >
      <AlertCircle className="h-6 w-6 text-[var(--urgent)]" aria-hidden="true" />
      <div className="flex max-w-sm flex-col gap-1">
        <h2 className="text-title text-[var(--text)]">{title}</h2>
        <p className="text-body text-[var(--text-muted)]">{description}</p>
      </div>
      <Button
        variant="secondary"
        onClick={onRetry ?? (() => router.refresh())}
      >
        Retry
      </Button>
    </div>
  );
}

