import * as React from "react";
import { Bell, Clock, FileText } from "lucide-react";
import { PurchaseCard } from "@/components/purchase/purchase-card";

const PREVIEW_POINTS = [
  {
    icon: Clock,
    title: "Countdowns first",
    description: "The nearest return window is always at the top.",
  },
  {
    icon: FileText,
    title: "Invoices attached",
    description: "Keep the bill with the purchase, privately.",
  },
  {
    icon: Bell,
    title: "Reminders at 9:00 AM",
    description: "Email and push, before a window closes.",
  },
];

const COMPACT_CARD_CLASS =
  "min-h-0 gap-2 p-2.5 [&>div]:gap-2 [&>div>div:first-child]:h-7 [&>div>div:first-child]:w-7 [&>div>div:first-child_svg]:h-3.5 [&>div>div:first-child_svg]:w-3.5 [&_h3]:text-[12.5px] [&_h3]:leading-[16px] [&_p]:hidden [&>div:last-child>span:first-child]:text-[20px] [&>div:last-child>span:first-child]:leading-[24px] [&>div:last-child>span:last-child]:text-[11px]";

/**
 * Section 4.5 Product Preview: two balanced columns with copy + three feature rows
 * on the left, and a phone-style frame on a soft cream panel on the right built from
 * the real PurchaseCard, CountdownBadge, and StatusChip components.
 */
export function ProductPreviewSection() {
  return (
    <div className="grid items-center gap-10 md:grid-cols-2 lg:gap-16">
      {/* Left column: overline, H2, and three icon rows */}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <span className="text-overline text-[var(--text-muted)]">
            See it in action
          </span>
          <h2 className="text-[26px] font-bold leading-[32px] text-[var(--text)] md:text-[32px] md:leading-[40px]">
            Your deadlines, in order of urgency
          </h2>
        </div>

        <div className="flex flex-col gap-5">
          {PREVIEW_POINTS.map((point) => {
            const Icon = point.icon;
            return (
              <div key={point.title} className="flex items-start gap-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-0.5">
                  <h3 className="text-body font-medium text-[var(--text)]">
                    {point.title}
                  </h3>
                  <p className="text-caption text-[var(--text-muted)]">
                    {point.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right column: soft darker cream panel with phone-style frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none flex items-center justify-center rounded-[20px] border border-[var(--border)] bg-[var(--border)]/35 p-6 sm:p-8"
      >
        <div className="w-full max-w-[260px] rounded-[26px] border border-[var(--border)] bg-[var(--bg)] p-3.5">
          <div className="mb-3 flex items-center justify-between gap-2 px-0.5">
            <span className="text-[14px] font-semibold leading-[20px] text-[var(--text)]">
              Needs attention
            </span>
            <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium leading-[14px] text-[var(--text-muted)]">
              Sample
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <PurchaseCard
              href="/home"
              productName="Headphones"
              deadlineLabel="Return"
              daysLeft={3}
              urgency="urgent"
              className={COMPACT_CARD_CLASS}
            />
            <PurchaseCard
              href="/home"
              productName="Laptop"
              deadlineLabel="Warranty"
              daysLeft={12}
              urgency="soon"
              className={COMPACT_CARD_CLASS}
            />
            <PurchaseCard
              href="/home"
              productName="Monitor"
              deadlineLabel="Warranty"
              daysLeft={220}
              urgency="safe"
              className={COMPACT_CARD_CLASS}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
