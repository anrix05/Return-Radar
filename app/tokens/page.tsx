"use client";

import * as React from "react";
import { Package } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";
import { FileDropzone } from "@/components/ui/file-dropzone";
import { StatusChip } from "@/components/ui/status-chip";
import { CountdownBadge } from "@/components/ui/countdown-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PurchaseCard } from "@/components/purchase/purchase-card";
import { DeadlineRow } from "@/components/deadline/deadline-row";

const COLOR_SWATCHES = [
  { name: "bg", hex: "#FAF7F2", cssVar: "var(--bg)" },
  { name: "surface", hex: "#FFFFFF", cssVar: "var(--surface)" },
  { name: "border", hex: "#E8E2DA", cssVar: "var(--border)" },
  { name: "text / primary", hex: "#24211F", cssVar: "var(--text)" },
  { name: "text-muted", hex: "#6B635C", cssVar: "var(--text-muted)" },
  { name: "urgent", hex: "#E85D3F", cssVar: "var(--urgent)" },
  { name: "urgent-tint", hex: "#FCE9E4", cssVar: "var(--urgent-tint)" },
  { name: "soon", hex: "#F4D06F", cssVar: "var(--soon)" },
  { name: "soon-tint", hex: "#FDF4D9", cssVar: "var(--soon-tint)" },
  { name: "safe", hex: "#4E9F6E", cssVar: "var(--safe)" },
  { name: "safe-tint", hex: "#E6F3EA", cssVar: "var(--safe-tint)" },
] as const;

export default function TokensPage() {
  const { showToast } = useToast();
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);

  return (
    <AppShell>
      <div className="flex flex-col gap-8">
        <header className="flex flex-col gap-1">
          <span className="text-overline text-[var(--text-muted)]">
            Phase 0 · Design System
          </span>
          <h1 className="text-heading text-[var(--text)]">
            ReturnRadar Tokens &amp; Components
          </h1>
          <p className="text-body text-[var(--text-muted)]">
            Reference page for colour tokens, Inter typography scale, spacing,
            and all reusable primitives.
          </p>
        </header>

        {/* Colours */}
        <section aria-labelledby="colors-heading" className="flex flex-col gap-4">
          <h2 id="colors-heading" className="text-title text-[var(--text)]">
            Colour Tokens
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {COLOR_SWATCHES.map((swatch) => (
              <div
                key={swatch.name}
                className="flex flex-col gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-3"
              >
                <div
                  className="h-12 w-full rounded-[10px] border border-[var(--border)]"
                  style={{ backgroundColor: swatch.cssVar }}
                  aria-hidden="true"
                />
                <div className="flex flex-col">
                  <span className="text-caption font-semibold text-[var(--text)]">
                    {swatch.name}
                  </span>
                  <span className="text-caption text-[var(--text-muted)]">
                    {swatch.hex}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Typography */}
        <section aria-labelledby="type-heading" className="flex flex-col gap-4">
          <h2 id="type-heading" className="text-title text-[var(--text)]">
            Typography (Inter)
          </h2>
          <div className="flex flex-col gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
            <div>
              <span className="text-overline text-[var(--text-muted)]">
                display · 40/44 · 700
              </span>
              <p className="text-display text-[var(--text)]">03</p>
            </div>
            <div>
              <span className="text-overline text-[var(--text-muted)]">
                heading · 22/30 · 700
              </span>
              <p className="text-heading text-[var(--text)]">
                Needs attention soon
              </p>
            </div>
            <div>
              <span className="text-overline text-[var(--text-muted)]">
                title · 18/26 · 600
              </span>
              <p className="text-title text-[var(--text)]">
                Sony WH-1000XM5 Headphones
              </p>
            </div>
            <div>
              <span className="text-overline text-[var(--text-muted)]">
                body · 16/24 · 400
              </span>
              <p className="text-body text-[var(--text)]">
                Add a purchase in under 15 seconds, then ReturnRadar tells you
                before a deadline passes.
              </p>
            </div>
            <div>
              <span className="text-overline text-[var(--text-muted)]">
                caption · 13/18 · 400
              </span>
              <p className="text-caption text-[var(--text-muted)]">
                Based on typical policy. Verify with the seller.
              </p>
            </div>
            <div>
              <span className="text-overline text-[var(--text-muted)]">
                overline · 12/16 · 600 · uppercase
              </span>
              <p className="text-overline text-[var(--text-muted)]">
                Return window
              </p>
            </div>
          </div>
        </section>

        {/* Buttons */}
        <section aria-labelledby="buttons-heading" className="flex flex-col gap-4">
          <h2 id="buttons-heading" className="text-title text-[var(--text)]">
            Buttons
          </h2>
          <div className="flex flex-wrap gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Destructive</Button>
            <Button variant="primary" disabled>
              Disabled
            </Button>
          </div>
        </section>

        {/* Form Controls */}
        <section aria-labelledby="forms-heading" className="flex flex-col gap-4">
          <h2 id="forms-heading" className="text-title text-[var(--text)]">
            Form Controls
          </h2>
          <div className="grid gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 md:grid-cols-2">
            <Input
              label="Product name"
              placeholder="e.g. MacBook Air M3"
              hint="Keep it short so you can spot it fast."
            />
            <Input
              label="Price (INR)"
              placeholder="1999"
              defaultValue="-50"
              error="Price must be 0 or more."
            />
            <Select
              label="Seller"
              defaultValue="amazon"
              options={[
                { value: "amazon", label: "Amazon India" },
                { value: "flipkart", label: "Flipkart" },
                { value: "myntra", label: "Myntra" },
                { value: "croma", label: "Croma" },
                { value: "other", label: "Other" },
              ]}
            />
            <DatePicker
              label="Purchase date"
              defaultValue="2026-11-27"
            />
            <div className="md:col-span-2">
              <FileDropzone
                file={selectedFile}
                onFileSelect={setSelectedFile}
              />
            </div>
          </div>
        </section>

        {/* Status Chips & Countdowns */}
        <section aria-labelledby="status-heading" className="flex flex-col gap-4">
          <h2 id="status-heading" className="text-title text-[var(--text)]">
            Status Chips &amp; Countdown Badges
          </h2>
          <div className="flex flex-col gap-6 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
            <div className="flex flex-wrap gap-2">
              <StatusChip status="urgent" />
              <StatusChip status="soon" />
              <StatusChip status="safe" />
              <StatusChip status="expired" />
              <StatusChip status="done" />
            </div>
            <div className="flex flex-wrap items-end gap-8">
              <CountdownBadge daysLeft={2} />
              <CountdownBadge daysLeft={0} />
              <CountdownBadge daysLeft={14} />
              <CountdownBadge daysLeft={-3} />
            </div>
          </div>
        </section>

        {/* Domain Cards */}
        <section aria-labelledby="cards-heading" className="flex flex-col gap-4">
          <h2 id="cards-heading" className="text-title text-[var(--text)]">
            PurchaseCard &amp; DeadlineRow
          </h2>
          <div className="flex flex-col gap-3">
            <PurchaseCard
              href="/tokens"
              productName="Sony WH-1000XM5 Wireless Headphones"
              seller="Amazon India"
              pricePaise={2499000}
              deadlineLabel="Return window"
              dueDate="2026-11-29"
              daysLeft={2}
              urgency="urgent"
            />
            <DeadlineRow
              typeLabel="Manufacturer Warranty"
              dueDate="2027-11-27"
              daysLeft={365}
              status="safe"
              fromPreset
              action={<Button variant="secondary">Mark done</Button>}
            />
          </div>
        </section>

        {/* Feedback, Empty & Skeleton */}
        <section aria-labelledby="feedback-heading" className="flex flex-col gap-4">
          <h2 id="feedback-heading" className="text-title text-[var(--text)]">
            Toast, ConfirmDialog, EmptyState &amp; Skeleton
          </h2>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="secondary"
              onClick={() => showToast("Purchase saved.", "success")}
            >
              Show success toast
            </Button>
            <Button
              variant="secondary"
              onClick={() => showToast("Could not upload file.", "error")}
            >
              Show error toast
            </Button>
            <Button variant="destructive" onClick={() => setDialogOpen(true)}>
              Open confirm dialog
            </Button>
          </div>

          <EmptyState
            icon={<Package className="h-6 w-6" />}
            title="No purchases yet"
            description="Add your first purchase in under 15 seconds to track its return window and warranty."
            action={<Button variant="primary">Add purchase</Button>}
          />

          <div className="flex flex-col gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
            <Skeleton className="h-5 w-48" label="Loading title" />
            <Skeleton className="h-4 w-72" label="Loading subtitle" />
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={dialogOpen}
        title="Delete purchase?"
        description="This removes the purchase, its deadlines, and any uploaded invoices."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          setDialogOpen(false);
          showToast("Deleted (preview).", "default");
        }}
        onCancel={() => setDialogOpen(false)}
      />
    </AppShell>
  );
}

