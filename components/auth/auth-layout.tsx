import * as React from "react";
import Link from "next/link";
import { ReturnRadarLogo } from "@/components/ui/logo";
import { KeepTheBillIllustration } from "@/components/landing/keep-the-bill-illustration";

export interface AuthLayoutProps {
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthLayout({ children, footer }: AuthLayoutProps) {
  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--bg)] text-[var(--text)] lg:grid lg:grid-cols-[45fr_55fr]">
      {/* Left soft panel (desktop lg+) */}
      <aside className="hidden flex-col justify-between border-r border-[var(--border)] bg-[var(--border)]/35 p-10 lg:flex">
        <div>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
          >
            <ReturnRadarLogo variant="mark" size={28} />
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-[420px] flex-col items-center gap-6 text-center">
          <KeepTheBillIllustration framed={false} className="h-[280px]" />
          <div className="flex flex-col gap-2">
            <h2 className="text-[24px] font-bold leading-[32px] text-[var(--text)]">
              Keep the bill. Beat the deadline.
            </h2>
            <p className="text-body text-[var(--text-muted)]">
              Add a purchase in 15 seconds and get reminded before it&apos;s too
              late.
            </p>
          </div>
        </div>

        <div className="h-6" aria-hidden="true" />
      </aside>

      {/* Right form column */}
      <main className="flex min-h-screen flex-col items-center justify-center px-6 py-10 lg:min-h-0 lg:py-12">
        <div className="mb-6 flex justify-center lg:hidden">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
          >
            <ReturnRadarLogo variant="mark" size={28} />
          </Link>
        </div>

        <div className="w-full max-w-[400px]">
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
            {children}
          </div>

          {footer && (
            <div className="mt-6 text-center text-caption text-[var(--text-muted)]">
              {footer}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
