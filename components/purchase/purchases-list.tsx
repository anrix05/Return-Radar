"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Package, Search } from "lucide-react";
import {
  filterAndSortPurchases,
  getDeadlineTypeLabel,
  parsePurchaseListParams,
  type DashboardPurchaseItem,
  type PurchaseFilter,
  type PurchaseSort,
} from "@/lib/dashboard";
import { computeDaysLeft, deriveDeadlineStatus } from "@/lib/deadlines";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { EmptyState } from "@/components/ui/empty-state";
import { PurchaseCard } from "@/components/purchase/purchase-card";

const FILTER_CHIPS: Array<{ value: PurchaseFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "returns", label: "Returns" },
  { value: "warranties", label: "Warranties" },
  { value: "expired", label: "Expired" },
];

export function PurchasesList({
  purchases,
  timezone,
}: {
  purchases: DashboardPurchaseItem[];
  timezone: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchId = React.useId();

  const params = React.useMemo(
    () =>
      parsePurchaseListParams({
        q: searchParams.get("q"),
        filter: searchParams.get("filter"),
        sort: searchParams.get("sort"),
      }),
    [searchParams]
  );

  const [queryInput, setQueryInput] = React.useState(params.q);

  const updateUrlParams = React.useCallback(
    (next: Partial<{ q: string; filter: PurchaseFilter; sort: PurchaseSort }>) => {
      const merged = { ...params, ...next };
      const sp = new URLSearchParams();
      if (merged.q) sp.set("q", merged.q);
      if (merged.filter !== "all") sp.set("filter", merged.filter);
      if (merged.sort !== "soonest") sp.set("sort", merged.sort);
      const qs = sp.toString();
      router.replace(qs ? `/purchases?${qs}` : "/purchases", { scroll: false });
    },
    [params, router]
  );

  const results = React.useMemo(
    () => filterAndSortPurchases(purchases, params, timezone),
    [purchases, params, timezone]
  );

  if (purchases.length === 0) {
    return (
      <EmptyState
        icon={<Package className="h-6 w-6" />}
        title="No purchases yet"
        description="Add your first purchase in under 15 seconds to track its return window and warranty."
        action={
          <Link href="/purchases/new">
            <Button variant="primary">Add purchase</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Search & Sort */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="relative flex-1">
          <label
            htmlFor={searchId}
            className="mb-1 block text-caption font-semibold text-[var(--text)]"
          >
            Search
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              id={searchId}
              name="q_filter"
              type="text"
              inputMode="search"
              autoComplete="off"
              data-form-type="other"
              value={queryInput}
              onChange={(e) => {
                const v = e.target.value;
                setQueryInput(v);
                updateUrlParams({ q: v.trim() });
              }}
              placeholder="Search by product or seller..."
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface)] pl-9 pr-4 py-2 text-body text-[var(--text)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
            />
          </div>
        </div>

        <div className="sm:w-52">
          <Select
            label="Sort by"
            value={params.sort}
            onChange={(e) =>
              updateUrlParams({ sort: e.target.value as PurchaseSort })
            }
            options={[
              { value: "soonest", label: "Soonest deadline" },
              { value: "newest", label: "Newest" },
            ]}
          />
        </div>
      </div>

      {/* Filter Chips */}
      <div
        role="group"
        aria-label="Filter purchases"
        className="flex flex-wrap gap-2"
      >
        {FILTER_CHIPS.map((chip) => {
          const active = params.filter === chip.value;
          return (
            <button
              key={chip.value}
              type="button"
              aria-pressed={active}
              onClick={() => updateUrlParams({ filter: chip.value })}
              className={cn(
                "min-h-[44px] rounded-full px-4 py-2 text-caption font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]",
                active
                  ? "bg-[var(--primary)] text-[var(--on-primary)]"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--bg)]"
              )}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Results */}
      {results.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="No matching purchases"
          description="Try a different search term or clear your filters."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQueryInput("");
                router.replace("/purchases", { scroll: false });
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {results.map((p) => {
            const openDeadlines = p.deadlines
              .filter((d) => d.status === "open")
              .sort((a, b) => a.due_date.localeCompare(b.due_date));
            const nearest = openDeadlines[0] ?? p.deadlines[0];
            const daysLeft = nearest
              ? computeDaysLeft(nearest.due_date, timezone)
              : undefined;
            const urgency =
              nearest && daysLeft !== undefined
                ? nearest.status === "dismissed"
                  ? "expired"
                  : deriveDeadlineStatus(daysLeft, nearest.status)
                : undefined;

            return (
              <PurchaseCard
                key={p.id}
                href={`/purchases/${p.id}`}
                productName={p.product_name}
                seller={p.seller}
                pricePaise={p.price_paise}
                imageUrl={p.image_url}
                deadlineLabel={
                  nearest
                    ? getDeadlineTypeLabel(nearest.type, nearest.label)
                    : undefined
                }
                dueDate={nearest?.due_date}
                daysLeft={daysLeft}
                urgency={urgency}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

