import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";

export const metadata: Metadata = {
  title: "Purchase Details | ReturnRadar",
  description: "View deadlines, upload invoices, and manage return or warranty status.",
};
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { computeDaysLeft, deriveDeadlineStatus } from "@/lib/deadlines";
import { formatInr, formatShortDate } from "@/lib/formatters";
import { AppShell } from "@/components/layout/app-shell";
import { DeadlineRow } from "@/components/deadline/deadline-row";
import { Skeleton } from "@/components/ui/skeleton";
import {
  MarkDeadlineDoneButton,
  PurchaseDetailActions,
} from "@/components/purchase/purchase-detail-actions";
import {
  PurchaseDocuments,
  type PurchaseDocumentItem,
} from "@/components/purchase/purchase-documents";

const DEADLINE_LABELS: Record<string, string> = {
  return: "Return window",
  replacement: "Replacement window",
  warranty: "Manufacturer warranty",
  extended_warranty: "Extended warranty",
  custom: "Custom deadline",
};

async function PurchaseDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: purchase }, { data: deadlines }, { data: documents }, { data: profile }] =
    await Promise.all([
      supabase
        .from("purchases")
        .select("*")
        .eq("id", id)
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("deadlines")
        .select("*")
        .eq("purchase_id", id)
        .eq("user_id", user.id)
        .order("due_date", { ascending: true }),
      supabase
        .from("documents")
        .select("id, original_filename, doc_type, mime_type, size_bytes, created_at")
        .eq("purchase_id", id)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("profiles")
        .select("timezone")
        .eq("id", user.id)
        .single(),
    ]);

  if (!purchase) {
    notFound();
  }

  const timezone = profile?.timezone ?? "Asia/Kolkata";
  const deadlineRows = deadlines ?? [];
  const hasOpenReturnOrReplacement = deadlineRows.some(
    (d) =>
      d.status === "open" &&
      (d.type === "return" || d.type === "replacement")
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-overline text-[var(--text-muted)]">
              {[purchase.seller || "Other seller", purchase.category]
                .filter(Boolean)
                .join(" · ")}
            </span>
            <h1 className="text-heading text-[var(--text)]">
              {purchase.product_name}
            </h1>
            <p className="text-body text-[var(--text-muted)]">
              {purchase.price_paise != null ? formatInr(purchase.price_paise) : "Price not set"}{" "}
              · Purchased {formatShortDate(purchase.purchase_date)}
              {purchase.delivery_date
                ? ` · Delivered ${formatShortDate(purchase.delivery_date)}`
                : ""}
            </p>
            {purchase.status !== "active" && (
              <p className="text-caption font-semibold text-[var(--text)]">
                Status: {purchase.status === "returned" ? "Returned" : "Archived"}
              </p>
            )}
          </div>

          <PurchaseDetailActions
            purchaseId={purchase.id}
            purchaseStatus={purchase.status}
            hasOpenReturnOrReplacement={hasOpenReturnOrReplacement}
          />
        </div>

        {purchase.notes && (
          <p className="border-t border-[var(--border)] pt-3 text-body text-[var(--text-muted)]">
            {purchase.notes}
          </p>
        )}
      </div>

      {/* Deadlines timeline */}
      <section aria-labelledby="deadlines-heading" className="flex flex-col gap-3">
        <h2 id="deadlines-heading" className="text-title text-[var(--text)]">
          Deadlines
        </h2>
        {deadlineRows.length === 0 ? (
          <p className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 text-body text-[var(--text-muted)]">
            No deadlines set for this purchase.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {deadlineRows.map((d) => {
              const daysLeft = computeDaysLeft(d.due_date, timezone);
              const urgency =
                d.status === "dismissed"
                  ? "expired"
                  : deriveDeadlineStatus(daysLeft, d.status);

              return (
                <DeadlineRow
                  key={d.id}
                  typeLabel={d.label || DEADLINE_LABELS[d.type] || d.type}
                  dueDate={d.due_date}
                  daysLeft={daysLeft}
                  status={urgency}
                  fromPreset={d.from_preset}
                  action={
                    d.status === "open" ? (
                      <MarkDeadlineDoneButton
                        deadlineId={d.id}
                        purchaseId={purchase.id}
                      />
                    ) : undefined
                  }
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Documents */}
      <section aria-labelledby="documents-heading" className="flex flex-col gap-3">
        <h2 id="documents-heading" className="text-title text-[var(--text)]">
          Documents
        </h2>
        <PurchaseDocuments
          purchaseId={purchase.id}
          initialDocuments={(documents ?? []) as PurchaseDocumentItem[]}
        />
      </section>
    </div>
  );
}

export default function PurchaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <AppShell>
      <div className="flex flex-col gap-4">
        <div>
          <Link
            href="/purchases"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-caption font-semibold text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to purchases
          </Link>
        </div>

        <Suspense
          fallback={
            <div className="flex flex-col gap-4">
              <Skeleton className="h-40 w-full" label="Loading purchase" />
              <Skeleton className="h-24 w-full" label="Loading deadlines" />
            </div>
          }
        >
          <PurchaseDetailContent params={params} />
        </Suspense>
      </div>
    </AppShell>
  );
}

