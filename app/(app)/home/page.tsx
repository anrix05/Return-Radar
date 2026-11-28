import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

export const metadata: Metadata = {
  title: "Home | ReturnRadar",
  description: "View upcoming return windows, warranties, and items needing attention.",
};
import { ArrowRight, CheckCircle2, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  computeDashboardStats,
  getNeedsAttentionDeadlines,
  getTimeOfDayGreeting,
  type DashboardPurchaseItem,
} from "@/lib/dashboard";
import { computeDaysLeft } from "@/lib/deadlines";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { PurchaseCard } from "@/components/purchase/purchase-card";
import { Skeleton } from "@/components/ui/skeleton";
import { HomeSearchBar } from "@/components/home/home-search-bar";

async function HomeContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, { data: purchases, error: purchasesErr }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("display_name, timezone")
        .eq("id", user.id)
        .single(),
      supabase
        .from("purchases")
        .select(
          "id, product_name, seller, price_paise, image_url, purchase_date, status, created_at, deadlines(id, type, label, due_date, status)"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

  if (purchasesErr) {
    return (
      <ErrorState
        title="Could not load dashboard"
        description={purchasesErr.message}
      />
    );
  }

  const timezone = profile?.timezone ?? "Asia/Kolkata";
  const greeting = getTimeOfDayGreeting(timezone);
  const items = (purchases ?? []) as DashboardPurchaseItem[];
  const stats = computeDashboardStats(items, timezone);
  const attention = getNeedsAttentionDeadlines(items, timezone, new Date(), 5);

  const expiredCount = items.reduce((count, p) => {
    if (p.status !== "active") return count;
    const hasExpired = p.deadlines.some(
      (d) =>
        d.status === "expired" ||
        (d.status === "open" && computeDaysLeft(d.due_date, timezone) < 0)
    );
    return count + (hasExpired ? 1 : 0);
  }, 0);

  return (
    <div className="flex flex-col gap-6">
      {/* Greeting */}
      <header className="flex flex-col gap-1">
        <h1 className="text-heading text-[var(--text)]">
          {greeting}
          {profile?.display_name ? `, ${profile.display_name}` : ""}!
        </h1>
        <p className="text-body text-[var(--text-muted)]">
          Keep your return windows and warranties on track.
        </p>
      </header>

      {/* Clean Search Bar */}
      <HomeSearchBar />

      {/* Focused Action Card (B-After inspired) */}
      <Link
        href="/purchases/new"
        className="flex items-center justify-between gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
      >
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[var(--urgent-tint)] text-[var(--urgent)]">
            <Plus className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-title text-[var(--text)]">Add a Purchase</p>
            <p className="text-caption text-[var(--text-muted)]">
              Log return window, warranty &amp; invoice in 15s
            </p>
          </div>
        </div>
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--on-primary)]"
          aria-hidden="true"
        >
          <ArrowRight className="h-5 w-5" />
        </span>
      </Link>

      {/* Clean Stats Row */}
      <section aria-label="Purchase summary" className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-4">
          <p className="truncate text-caption text-[var(--text-muted)]">Purchases</p>
          <p className="mt-1 text-heading text-[var(--text)]">
            {stats.activePurchases}
          </p>
        </div>
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-4">
          <p className="truncate text-caption text-[var(--text-muted)]">Warranties</p>
          <p className="mt-1 text-heading text-[var(--text)]">
            {stats.activeWarranties}
          </p>
        </div>
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-4">
          <p className="truncate text-caption text-[var(--text-muted)]">Expiring</p>
          <p className="mt-1 text-heading text-[var(--text)]">
            {stats.expiringSoon}
          </p>
        </div>
      </section>

      {/* Needs attention */}
      <section aria-labelledby="attention-heading" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="attention-heading" className="text-title text-[var(--text)]">
            Needs attention
          </h2>
          <Link
            href="/purchases"
            className="inline-flex min-h-[44px] items-center gap-1 text-caption font-semibold text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            See all
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {attention.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="h-6 w-6" />}
            title="Nothing needs attention"
            description={
              items.length === 0
                ? "Add your first purchase in under 15 seconds to track return windows and warranties."
                : "All upcoming return and warranty deadlines are clear."
            }
            action={
              items.length === 0 ? (
                <Link href="/purchases/new">
                  <Button variant="primary">Add purchase</Button>
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="flex flex-col gap-3">
            {attention.map((item) => (
              <PurchaseCard
                key={item.deadlineId}
                href={`/purchases/${item.purchaseId}`}
                productName={item.productName}
                seller={item.seller}
                pricePaise={item.pricePaise}
                imageUrl={item.imageUrl}
                deadlineLabel={item.deadlineLabel}
                dueDate={item.dueDate}
                daysLeft={item.daysLeft}
                urgency={item.urgency}
              />
            ))}
          </div>
        )}

        {expiredCount > 0 && (
          <div className="flex items-center justify-between rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
            <span className="text-caption text-[var(--text-muted)]">
              {expiredCount} {expiredCount === 1 ? "purchase has" : "purchases have"} expired deadlines
            </span>
            <Link
              href="/purchases?filter=expired"
              className="inline-flex min-h-[44px] items-center text-caption font-semibold text-[var(--text)] underline underline-offset-4"
            >
              Review expired
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}

export default function HomePage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="flex flex-col gap-6">
            <Skeleton className="h-12 w-64" label="Loading greeting" />
            <Skeleton className="h-12 w-full rounded-full" label="Loading search" />
            <Skeleton className="h-20 w-full" label="Loading action" />
            <Skeleton className="h-24 w-full" label="Loading deadlines" />
          </div>
        }
      >
        <HomeContent />
      </Suspense>
    </AppShell>
  );
}
