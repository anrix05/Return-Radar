"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--urgent-tint)] text-[var(--urgent)]">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="text-heading text-[var(--text)]">Something went wrong</h1>
      <p className="text-body text-[var(--text-muted)]">
        {error.message || "An unexpected error occurred."}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button variant="primary" onClick={reset}>
          Try again
        </Button>
        <Link href="/home">
          <Button variant="secondary">Go home</Button>
        </Link>
      </div>
    </main>
  );
}

