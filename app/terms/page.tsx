import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ReturnRadarLogo } from "@/components/ui/logo";

export const metadata: Metadata = {
  title: "Terms and Conditions | ReturnRadar",
  description:
    "Terms of use for ReturnRadar purchase, deadline, and warranty tracking.",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-[800px] items-center justify-between px-4 py-4 md:px-8">
          <Link href="/" className="rounded-[10px]">
            <ReturnRadarLogo variant="mark" size={26} />
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-caption font-semibold text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </Link>
        </div>
      </header>

      <main className="mx-auto flex max-w-[800px] flex-col gap-6 px-4 py-10 md:px-8">
        <div>
          <h1 className="text-heading text-[var(--text)]">
            Terms and Conditions
          </h1>
          <p className="mt-1 text-caption text-[var(--text-muted)]">
            Last updated: 28 November 2026
          </p>
        </div>

        <section className="flex flex-col gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 text-body text-[var(--text)]">
          <h2 className="text-title">1. Personal tracking tool</h2>
          <p className="text-[var(--text-muted)]">
            ReturnRadar is provided for personal tracking of purchase dates,
            return windows, warranties, and invoices. You are responsible for
            the accuracy of the dates and documents you save.
          </p>

          <h2 className="mt-2 text-title">2. Seller policy suggestions</h2>
          <p className="text-[var(--text-muted)]">
            Any seller return or replacement suggestion shown in ReturnRadar is
            informational only and based on typical policy terms. Actual return,
            replacement, and warranty eligibility is governed by the seller and
            manufacturer on your order page and invoice. Always verify with the
            seller.
          </p>

          <h2 className="mt-2 text-title">3. Reminders</h2>
          <p className="text-[var(--text-muted)]">
            ReturnRadar schedules email and push reminders as a convenience.
            Delivery depends on third-party email and browser push providers, so
            you should not rely solely on reminders for time-critical claims.
          </p>

          <h2 className="mt-2 text-title">4. Acceptable use</h2>
          <p className="text-[var(--text-muted)]">
            Do not upload unlawful content or attempt to bypass authentication,
            rate limits, or storage validation.
          </p>
        </section>
      </main>
    </div>
  );
}

