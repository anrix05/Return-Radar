"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";
import { FileDropzone } from "@/components/ui/file-dropzone";
import { StatusChip } from "@/components/ui/status-chip";
import { useToast } from "@/components/ui/toast";
import {
  addMonths,
  calculatePolicyDeadline,
  computeDaysLeft,
  deriveDeadlineStatus,
  getTodayInTimezone,
  type DateBasis,
  type DeadlineType,
} from "@/lib/deadlines";
import { paiseToInrInput } from "@/lib/money";
import type { PolicyPresetRecord } from "@/lib/policy-presets";
import {
  createPurchaseAction,
  updatePurchaseAction,
} from "@/lib/purchase-actions";
import type { DeadlineInput } from "@/lib/validators/purchase";

const SELLER_OPTIONS = [
  { value: "", label: "Select seller" },
  { value: "Amazon India", label: "Amazon India" },
  { value: "Flipkart", label: "Flipkart" },
  { value: "Myntra", label: "Myntra" },
  { value: "Croma", label: "Croma" },
  { value: "Other", label: "Other" },
];

const CATEGORY_OPTIONS = [
  { value: "", label: "Select category" },
  { value: "Electronics", label: "Electronics" },
  { value: "Fashion", label: "Fashion" },
  { value: "Appliances", label: "Appliances" },
  { value: "Other", label: "Other" },
];

const DEADLINE_TYPE_OPTIONS = [
  { value: "return", label: "Return window" },
  { value: "replacement", label: "Replacement window" },
  { value: "warranty", label: "Manufacturer warranty" },
  { value: "extended_warranty", label: "Extended warranty" },
  { value: "custom", label: "Custom deadline" },
];

export interface InitialPurchaseData {
  id: string;
  product_name: string;
  seller: string | null;
  category: string | null;
  price_paise: number | null;
  image_url?: string | null;
  purchase_date: string;
  delivery_date: string | null;
  notes: string | null;
  deadlines: DeadlineInput[];
}

export interface PurchaseFormProps {
  mode: "create" | "edit";
  initialData?: InitialPurchaseData;
  presets: PolicyPresetRecord[];
  timezone?: string;
}

export function PurchaseForm({
  mode,
  initialData,
  presets,
  timezone = "Asia/Kolkata",
}: PurchaseFormProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const today = React.useMemo(() => getTodayInTimezone(timezone), [timezone]);

  const initialSellerPreset = React.useMemo(() => {
    const s = initialData?.seller ?? "";
    if (!s) return "";
    const known = ["Amazon India", "Flipkart", "Myntra", "Croma"];
    return known.includes(s) ? s : "Other";
  }, [initialData?.seller]);

  const [productName, setProductName] = React.useState(
    initialData?.product_name ?? ""
  );
  const [sellerSelect, setSellerSelect] = React.useState(initialSellerPreset);
  const [customSeller, setCustomSeller] = React.useState(
    initialSellerPreset === "Other" ? initialData?.seller ?? "" : ""
  );
  const [category, setCategory] = React.useState(initialData?.category ?? "");
  const [priceInr, setPriceInr] = React.useState(
    paiseToInrInput(initialData?.price_paise)
  );
  const [purchaseDate, setPurchaseDate] = React.useState(
    initialData?.purchase_date ?? today
  );
  const [deliveryDate, setDeliveryDate] = React.useState(
    initialData?.delivery_date ?? ""
  );
  const [notes, setNotes] = React.useState(initialData?.notes ?? "");
  const [deadlines, setDeadlines] = React.useState<DeadlineInput[]>(
    initialData?.deadlines ?? []
  );

  const [ignoredPresetKey, setIgnoredPresetKey] = React.useState<string | null>(
    null
  );
  const [showBasisPicker, setShowBasisPicker] = React.useState(false);
  const [selectedBasis, setSelectedBasis] = React.useState<DateBasis>(
    deliveryDate ? "delivery_date" : "purchase_date"
  );
  const [customStartDate, setCustomStartDate] = React.useState(today);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [attachedFile, setAttachedFile] = React.useState<File | null>(null);
  const [imageUrl, setImageUrl] = React.useState<string | null>(
    initialData?.image_url ?? null
  );
  const [imageManuallyCleared, setImageManuallyCleared] = React.useState(false);

  React.useEffect(() => {
    const q = productName.trim();
    if (q.length < 3 || imageManuallyCleared) return;
    if (mode === "edit" && initialData?.image_url && q === initialData.product_name) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/product-image?q=${encodeURIComponent(q)}`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = (await res.json()) as { imageUrl?: string | null };
        if (data.imageUrl) {
          setImageUrl(data.imageUrl);
        }
      } catch {
        // Ignore aborted or failed lookup
      }
    }, 650);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [productName, imageManuallyCleared, mode, initialData?.image_url, initialData?.product_name]);

  const effectiveSeller =
    sellerSelect === "Other" ? customSeller.trim() : sellerSelect;

  const matchedPreset = React.useMemo(() => {
    if (!effectiveSeller || !category || sellerSelect === "Other") return null;
    return (
      presets.find(
        (p) =>
          p.seller.toLowerCase() === effectiveSeller.toLowerCase() &&
          (p.category ?? "").toLowerCase() === category.toLowerCase()
      ) ?? null
    );
  }, [effectiveSeller, category, sellerSelect, presets]);

  const presetKey = matchedPreset
    ? `${matchedPreset.seller}::${matchedPreset.category ?? ""}`
    : null;

  const showSuggestion =
    Boolean(matchedPreset) && presetKey !== ignoredPresetKey;

  const applyPresetSuggestion = () => {
    if (!matchedPreset) return;

    const hasManualReturnOrReplacement = deadlines.some(
      (d) =>
        d.is_manual && (d.type === "return" || d.type === "replacement")
    );
    if (
      hasManualReturnOrReplacement &&
      !window.confirm(
        "Replace your manually edited return/replacement deadline with the suggested one?"
      )
    ) {
      return;
    }

    const nextDeadlines = deadlines.filter(
      (d) => d.type !== "return" && d.type !== "replacement"
    );

    const pushIfDuration = (
      type: DeadlineType,
      days: number | null,
      label: string
    ) => {
      const calc = calculatePolicyDeadline({
        purchaseDate,
        deliveryDate: deliveryDate || null,
        customStartDate: selectedBasis === "custom" ? customStartDate : null,
        dateBasis: selectedBasis,
        durationDays: days,
        policyType: type,
        timezone,
      });
      if (!calc) return;
      nextDeadlines.unshift({
        type,
        label,
        start_date: calc.startDate,
        due_date: calc.dueDate,
        status: "open",
        from_preset: true,
        date_basis: calc.dateBasis,
        source_url: matchedPreset.source_url,
        confidence_level: matchedPreset.confidence_level,
        is_manual: false,
      });
    };

    pushIfDuration("return", matchedPreset.return_days, "Return window");
    pushIfDuration(
      "replacement",
      matchedPreset.replacement_days,
      "Replacement window"
    );

    setDeadlines(nextDeadlines);
    setShowBasisPicker(false);
    showToast("Suggested window added to Deadlines preview.", "success");
  };

  const addManualDeadline = (type: DeadlineType = "warranty") => {
    const start = purchaseDate || today;
    const due =
      type === "warranty" ? addMonths(start, 12) : start;
    setDeadlines((prev) => [
      ...prev,
      {
        type,
        label:
          type === "warranty"
            ? "Manufacturer warranty"
            : type === "extended_warranty"
            ? "Extended warranty"
            : type === "return"
            ? "Return window"
            : type === "replacement"
            ? "Replacement window"
            : "Custom deadline",
        start_date: start,
        due_date: due,
        status: "open",
        from_preset: false,
        date_basis: "purchase_date",
        source_url: null,
        confidence_level: null,
        is_manual: true,
      },
    ]);
  };

  const updateDeadlineAt = (index: number, patch: Partial<DeadlineInput>) => {
    setDeadlines((prev) =>
      prev.map((d, i) =>
        i === index
          ? {
              ...d,
              ...patch,
              is_manual: true,
              from_preset: false,
            }
          : d
      )
    );
  };

  const removeDeadlineAt = (index: number) => {
    setDeadlines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    const payload = {
      product_name: productName,
      seller: effectiveSeller || null,
      category: category || null,
      price_inr: priceInr,
      image_url: imageUrl,
      purchase_date: purchaseDate,
      delivery_date: deliveryDate || null,
      notes: notes || null,
      deadlines,
    };

    try {
      const result =
        mode === "create"
          ? await createPurchaseAction(payload)
          : await updatePurchaseAction(initialData!.id, payload);

      if (!result.ok) {
        setErrorMsg(result.error);
        showToast(result.error, "error");
        return;
      }

      if (mode === "create" && attachedFile) {
        const fd = new FormData();
        fd.append("file", attachedFile);
        fd.append("purchaseId", result.data.id);
        fd.append("docType", "invoice");
        const uploadRes = await fetch("/api/documents", {
          method: "POST",
          body: fd,
        });
        if (!uploadRes.ok) {
          const uploadErr = await uploadRes.json().catch(() => ({}));
          showToast(
            uploadErr.error ?? "Purchase saved, but document upload failed.",
            "error"
          );
          router.push(`/purchases/${result.data.id}`);
          return;
        }
      }

      showToast(
        mode === "create" ? "Purchase saved." : "Purchase updated.",
        "success"
      );
      router.push(`/purchases/${result.data.id}`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Could not save purchase. Please refresh the page and try again.";
      setErrorMsg(msg);
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6" noValidate>
      {errorMsg && (
        <div
          role="alert"
          className="rounded-[12px] border border-[var(--urgent)] bg-[var(--urgent-tint)] px-4 py-3 text-body text-[var(--text)]"
        >
          {errorMsg}
        </div>
      )}

      {/* Core purchase details */}
      <div className="grid gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6 md:grid-cols-2">
        <div className="flex items-end gap-3 md:col-span-2">
          <div className="flex-1">
            <Input
              label="Product name"
              placeholder="e.g. Sony WH-1000XM5 Headphones"
              value={productName}
              onChange={(e) => {
                setProductName(e.target.value);
                setImageManuallyCleared(false);
              }}
              required
              autoFocus={mode === "create"}
            />
          </div>
          {imageUrl && (
            <div className="relative h-11 w-11 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt={productName || "Product"}
                className="h-11 w-11 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] object-cover"
              />
              <button
                type="button"
                aria-label="Remove product image"
                onClick={() => {
                  setImageUrl(null);
                  setImageManuallyCleared(true);
                }}
                className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[11px] font-bold text-[var(--text)] cursor-pointer"
              >
                ×
              </button>
            </div>
          )}
        </div>

        <Select
          label="Seller"
          value={sellerSelect}
          onChange={(e) => {
            setSellerSelect(e.target.value);
            setShowBasisPicker(false);
          }}
          options={SELLER_OPTIONS}
        />

        <Select
          label="Category"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setShowBasisPicker(false);
          }}
          options={CATEGORY_OPTIONS}
        />

        {sellerSelect === "Other" && (
          <div className="md:col-span-2">
            <Input
              label="Custom seller name"
              placeholder="e.g. Reliance Digital"
              value={customSeller}
              onChange={(e) => setCustomSeller(e.target.value)}
            />
          </div>
        )}

        <Input
          label="Price (INR)"
          inputMode="decimal"
          placeholder="e.g. 2499"
          value={priceInr}
          onChange={(e) => setPriceInr(e.target.value)}
        />

        <DatePicker
          label="Purchase date"
          value={purchaseDate}
          onChange={(e) => setPurchaseDate(e.target.value)}
          required
        />

        <DatePicker
          label="Delivery date (optional)"
          value={deliveryDate}
          onChange={(e) => setDeliveryDate(e.target.value)}
          hint="Used when a seller policy starts from delivery."
        />

        <Input
          label="Notes (optional)"
          placeholder="Order ID, colour, or serial number"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        {mode === "create" && (
          <div className="md:col-span-2">
            <FileDropzone
              label="Invoice or warranty document (optional)"
              file={attachedFile}
              onFileSelect={setAttachedFile}
              disabled={submitting}
            />
          </div>
        )}
      </div>

      {/* Compact Policy Suggestion */}
      {showSuggestion && matchedPreset && (
        <section
          aria-label="Policy suggestion"
          className="flex flex-col gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-overline text-[var(--text-muted)]">
                Policy suggestion
              </span>
              <p className="text-body font-semibold text-[var(--text)]">
                {matchedPreset.seller} · {matchedPreset.category}
              </p>
            </div>
            <StatusChip
              status={
                matchedPreset.is_verified ? "safe" : "soon"
              }
            />
          </div>

          <div className="grid gap-1 text-caption text-[var(--text)] sm:grid-cols-3">
            <p>
              Return window:{" "}
              <strong>
                {matchedPreset.return_days != null
                  ? `${matchedPreset.return_days} days`
                  : "Not specified"}
              </strong>
            </p>
            <p>
              Replacement window:{" "}
              <strong>
                {matchedPreset.replacement_days != null
                  ? `${matchedPreset.replacement_days} days`
                  : "Not specified"}
              </strong>
            </p>
            <p>
              Warranty:{" "}
              <strong>
                {matchedPreset.default_warranty_months != null
                  ? `${matchedPreset.default_warranty_months} months`
                  : "Not specified"}
              </strong>
            </p>
          </div>

          <p className="text-caption text-[var(--text-muted)]">
            {matchedPreset.is_verified ? "Verified policy" : "Provisional suggestion"}
            {matchedPreset.note ? `: ${matchedPreset.note}` : ""}
          </p>

          {matchedPreset.source_url && (
            <div>
              <a
                href={matchedPreset.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 text-caption font-semibold text-[var(--text)] underline underline-offset-4"
              >
                View official policy
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          )}

          {showBasisPicker && (
            <div className="flex flex-col gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3">
              <Select
                label="Policy starts from"
                value={selectedBasis}
                onChange={(e) => setSelectedBasis(e.target.value as DateBasis)}
                options={[
                  { value: "purchase_date", label: "Order / purchase date" },
                  {
                    value: "delivery_date",
                    label: deliveryDate
                      ? `Delivery date (${deliveryDate})`
                      : "Delivery date (falls back to purchase date)",
                  },
                  { value: "custom", label: "Custom policy start date" },
                ]}
              />
              {selectedBasis === "custom" && (
                <DatePicker
                  label="Custom start date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                />
              )}
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" onClick={applyPresetSuggestion}>
                  Calculate &amp; add deadline
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setShowBasisPicker(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {!showBasisPicker && (
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                variant="primary"
                onClick={() => {
                  setSelectedBasis(
                    deliveryDate ? "delivery_date" : "purchase_date"
                  );
                  setShowBasisPicker(true);
                }}
              >
                Apply suggestion
              </Button>
              <Button
                variant="secondary"
                onClick={() => addManualDeadline("return")}
              >
                Edit manually
              </Button>
              <Button
                variant="ghost"
                onClick={() => setIgnoredPresetKey(presetKey)}
              >
                Ignore
              </Button>
            </div>
          )}
        </section>
      )}

      {/* Deadlines Preview */}
      <section
        aria-label="Deadlines preview"
        className="flex flex-col gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-title text-[var(--text)]">Deadlines preview</h2>
            <p className="text-caption text-[var(--text-muted)]">
              Add, edit, or remove return and warranty deadlines.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => addManualDeadline("warranty")}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add warranty
            </Button>
            <Button
              variant="ghost"
              onClick={() => addManualDeadline("return")}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add return
            </Button>
          </div>
        </div>

        {deadlines.length === 0 ? (
          <p className="rounded-[10px] border border-dashed border-[var(--border)] px-4 py-4 text-caption text-[var(--text-muted)]">
            No deadlines added yet. Apply a seller suggestion above or add a
            warranty/return deadline manually.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {deadlines.map((dl, idx) => {
              const daysLeft = computeDaysLeft(dl.due_date, timezone);
              const urgency = deriveDeadlineStatus(
                daysLeft,
                dl.status ?? "open"
              );
              return (
                <div
                  key={dl.id ?? `dl-${idx}`}
                  className="flex flex-col gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusChip status={urgency} />
                    <button
                      type="button"
                      onClick={() => removeDeadlineAt(idx)}
                      aria-label="Remove deadline"
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <Select
                      label="Type"
                      value={dl.type}
                      onChange={(e) =>
                        updateDeadlineAt(idx, {
                          type: e.target.value as DeadlineType,
                        })
                      }
                      options={DEADLINE_TYPE_OPTIONS}
                    />
                    <DatePicker
                      label="Due date"
                      value={dl.due_date}
                      onChange={(e) =>
                        updateDeadlineAt(idx, { due_date: e.target.value })
                      }
                    />
                  </div>

                  {dl.from_preset && (
                    <p className="text-caption text-[var(--text-muted)]">
                      Based on typical policy. Verify with the seller.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button
          variant="secondary"
          onClick={() => router.back()}
          disabled={submitting}
        >
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={submitting}>
          {submitting
            ? "Saving..."
            : mode === "create"
            ? "Save purchase"
            : "Save changes"}
        </Button>
      </div>
    </form>
  );
}

