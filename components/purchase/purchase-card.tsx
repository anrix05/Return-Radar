"use client";

import * as React from "react";
import Link from "next/link";
import {
  Camera,
  Headphones,
  Laptop,
  Monitor,
  RotateCcw,
  ShieldCheck,
  Shirt,
  Smartphone,
  Watch,
} from "lucide-react";
import { StatusChip, type UrgencyStatus } from "@/components/ui/status-chip";
import { CountdownBadge } from "@/components/ui/countdown-badge";
import { formatInr, formatShortDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export interface PurchaseCardProps {
  href: string;
  productName: string;
  seller?: string | null;
  pricePaise?: number | null;
  imageUrl?: string | null;
  deadlineLabel?: string;
  dueDate?: string;
  daysLeft?: number;
  urgency?: UrgencyStatus;
  className?: string;
}

function renderSmartProductIcon(productName: string, isWarranty?: boolean) {
  const n = productName.toLowerCase();
  if (/\b(watch|smartwatch|band|fitbit|garmin|noise|halo|boat|amazfit|fire-boltt)\b/.test(n))
    return <Watch className="h-5 w-5" />;
  if (/\b(phone|iphone|pixel|galaxy|oneplus|redmi|realme|nothing)\b/.test(n))
    return <Smartphone className="h-5 w-5" />;
  if (/\b(laptop|macbook|notebook|thinkpad|ideapad)\b/.test(n))
    return <Laptop className="h-5 w-5" />;
  if (/\b(headphone|earbud|earphone|airpod|buds|sony wh|speaker)\b/.test(n))
    return <Headphones className="h-5 w-5" />;
  if (/\b(tv|monitor|display|screen)\b/.test(n))
    return <Monitor className="h-5 w-5" />;
  if (/\b(camera|dslr|lens|gopro)\b/.test(n))
    return <Camera className="h-5 w-5" />;
  if (/\b(shirt|shoe|sneaker|jacket|jeans|dress|kurta|hoodie)\b/.test(n))
    return <Shirt className="h-5 w-5" />;
  return isWarranty ? (
    <ShieldCheck className="h-5 w-5" />
  ) : (
    <RotateCcw className="h-5 w-5" />
  );
}

export function PurchaseCard({
  href,
  productName,
  seller,
  pricePaise,
  imageUrl,
  deadlineLabel,
  dueDate,
  daysLeft,
  urgency,
  className,
}: PurchaseCardProps) {
  const [imgFailed, setImgFailed] = React.useState(false);
  const isWarranty = deadlineLabel?.toLowerCase().includes("warranty");
  const showImage = Boolean(imageUrl && !imgFailed);

  return (
    <Link
      href={href}
      className={cn(
        "flex min-h-[84px] items-center justify-between gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]",
        className
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--bg)] text-[var(--text)]"
          aria-hidden="true"
        >
          {showImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl!}
              alt={productName}
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            renderSmartProductIcon(productName, isWarranty)
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            {urgency && <StatusChip status={urgency} />}
            {deadlineLabel && (
              <span className="text-overline text-[var(--text-muted)]">
                {deadlineLabel}
              </span>
            )}
          </div>
          <h3 className="truncate text-title text-[var(--text)]">
            {productName}
          </h3>
          <p className="truncate text-caption text-[var(--text-muted)]">
            {[
              seller || "Other seller",
              pricePaise != null ? formatInr(pricePaise) : null,
              dueDate ? `Due ${formatShortDate(dueDate)}` : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </div>

      {daysLeft != null && <CountdownBadge daysLeft={daysLeft} />}
    </Link>
  );
}
