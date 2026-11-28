import * as React from "react";
import { Bell, FileText, Plus } from "lucide-react";
import { ReturnRadarLogo } from "@/components/ui/logo";
import { PurchaseCard } from "@/components/purchase/purchase-card";
import { DeadlineRow } from "@/components/deadline/deadline-row";

/**
 * Framed desktop + mobile dashboard preview built from real ReturnRadar
 * components (PurchaseCard, DeadlineRow, ReturnRadarLogo) with decorative sample data.
 */
export function ProductPreviewFrames() {
  return (
    <div aria-hidden="true" className="pointer-events-none select-none">
      <div className="grid items-start gap-6 lg:grid-cols-[1.55fr_1fr]">
        {/* Desktop dashboard frame */}
        <div className="min-w-0 overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
          {/* Window bar */}
          <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--bg)] px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--border)]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--border)]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--border)]" />
            </div>
            <span className="text-[12px] leading-4 text-[var(--text-muted)]">
              returnradar.anrix.tech/home
            </span>
            <span className="w-8" />
          </div>

          <div className="grid min-w-0 md:grid-cols-[180px_1fr]">
            {/* Sidebar */}
            <div className="hidden border-r border-[var(--border)] bg-[var(--surface)] p-4 md:flex md:flex-col md:gap-4">
              <ReturnRadarLogo variant="mark" size={22} />
              <div className="flex flex-col gap-1 text-caption">
                <div className="rounded-[8px] bg-[var(--primary)] px-3 py-2 font-semibold text-[var(--on-primary)]">
                  Home
                </div>
                <div className="rounded-[8px] px-3 py-2 text-[var(--text-muted)]">
                  Purchases
                </div>
                <div className="rounded-[8px] px-3 py-2 text-[var(--text-muted)]">
                  Add purchase
                </div>
                <div className="rounded-[8px] px-3 py-2 text-[var(--text-muted)]">
                  Settings
                </div>
              </div>
            </div>

            {/* Main dashboard area */}
            <div className="min-w-0 bg-[var(--bg)] p-4 sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-body font-bold text-[var(--text)]">
                    Upcoming deadlines
                  </p>
                  <p className="text-caption text-[var(--text-muted)]">
                    Sorted by soonest window
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-[8px] bg-[var(--primary)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--on-primary)]">
                  <Plus className="h-3.5 w-3.5" />
                  Add purchase
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                <PurchaseCard
                  href="/home"
                  productName="Sony WH-1000XM5 Headphones"
                  seller="Amazon India"
                  pricePaise={2499000}
                  deadlineLabel="Return window"
                  dueDate="2026-12-01"
                  daysLeft={3}
                  urgency="urgent"
                />
                <PurchaseCard
                  href="/home"
                  productName="MacBook Air M3"
                  seller="Croma"
                  pricePaise={11490000}
                  deadlineLabel="Manufacturer warranty"
                  dueDate="2026-12-10"
                  daysLeft={12}
                  urgency="soon"
                />
                <PurchaseCard
                  href="/home"
                  productName="LG 27-inch 4K Monitor"
                  seller="Flipkart"
                  pricePaise={2849900}
                  deadlineLabel="Manufacturer warranty"
                  dueDate="2027-11-18"
                  daysLeft={355}
                  urgency="safe"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Mobile frame */}
        <div className="mx-auto w-full max-w-[340px] min-w-0 overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--bg)] lg:max-w-none">
          <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3">
            <ReturnRadarLogo variant="mark" size={20} />
            <span className="inline-flex items-center gap-1 rounded-[8px] bg-[var(--primary)] px-2.5 py-1 text-[12px] font-semibold text-[var(--on-primary)]">
              <Plus className="h-3 w-3" />
              Add
            </span>
          </div>

          <div className="flex flex-col gap-3 p-4">
            <DeadlineRow
              typeLabel="Return window"
              dueDate="2026-12-01"
              daysLeft={3}
              status="urgent"
              fromPreset
            />

            <div className="flex items-center justify-between rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-caption">
              <span className="flex items-center gap-2 font-medium text-[var(--text)]">
                <FileText className="h-4 w-4 text-[var(--text-muted)]" />
                invoice-sony-xm5.pdf
              </span>
              <span className="text-[var(--text-muted)]">Private</span>
            </div>

            <div className="flex items-center gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-caption text-[var(--text-muted)]">
              <Bell className="h-4 w-4 shrink-0 text-[var(--urgent)]" />
              <span>9:00 AM reminder scheduled</span>
            </div>
          </div>
        </div>
      </div>

      {/* Three one-line captions */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <p className="text-caption font-semibold text-[var(--text)]">
          Countdowns first
        </p>
        <p className="text-caption font-semibold text-[var(--text)]">
          Invoices attached
        </p>
        <p className="text-caption font-semibold text-[var(--text)]">
          Reminders at 9:00 AM
        </p>
      </div>
    </div>
  );
}
