import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ReturnRadarLogo } from "@/components/ui/logo";

export const metadata: Metadata = {
  title: "Privacy Policy | ReturnRadar",
  description:
    "How ReturnRadar stores, protects, and deletes your purchase records and private invoices.",
};

export default function PrivacyPolicyPage() {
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
          <h1 className="text-heading text-[var(--text)]">Privacy Policy</h1>
          <p className="mt-1 text-caption text-[var(--text-muted)]">
            Last updated: 28 November 2026
          </p>
        </div>

        <section className="flex flex-col gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 text-body text-[var(--text)]">
          <h2 className="text-title">1. Data we collect</h2>
          <p className="text-[var(--text-muted)]">
            ReturnRadar collects only the information needed to track your
            purchases and send reminders: your account email address, display
            name, timezone, reminder preferences, purchase details you enter,
            and invoice or warranty files you choose to upload.
          </p>

          <h2 className="mt-2 text-title">2. Private storage and isolation</h2>
          <p className="text-[var(--text-muted)]">
            All database tables enforce Row Level Security so your records are
            accessible only to your authenticated account. Uploaded invoices and
            warranty documents are stored in a private Supabase Storage bucket
            and served only through short-lived 60-second signed URLs.
          </p>

          <h2 className="mt-2 text-title">3. Notifications</h2>
          <p className="text-[var(--text-muted)]">
            If enabled in Settings, ReturnRadar sends scheduled deadline
            reminders via email (Resend) and browser Web Push. You can disable
            either channel or remove device subscriptions at any time.
          </p>

          <h2 className="mt-2 text-title">4. Account deletion</h2>
          <p className="text-[var(--text-muted)]">
            You can permanently delete your account from Settings. Deletion
            requires recent authentication and permanently removes all uploaded
            files from storage as well as all purchases, deadlines, reminders,
            push subscriptions, and your authentication record.
          </p>
        </section>
      </main>
    </div>
  );
}

