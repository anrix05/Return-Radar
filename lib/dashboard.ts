import {
  computeDaysLeft,
  deriveDeadlineStatus,
  type DeadlineStatus,
  type DeadlineType,
} from "@/lib/deadlines";
import type { UrgencyStatus } from "@/components/ui/status-chip";

export interface DashboardDeadlineItem {
  id: string;
  type: DeadlineType;
  label: string | null;
  due_date: string;
  status: DeadlineStatus;
}

export interface DashboardPurchaseItem {
  id: string;
  product_name: string;
  seller: string | null;
  price_paise: number | null;
  image_url?: string | null;
  purchase_date: string;
  status: "active" | "returned" | "archived";
  created_at: string;
  deadlines: DashboardDeadlineItem[];
}

export interface AttentionCardItem {
  purchaseId: string;
  deadlineId: string;
  productName: string;
  seller: string | null;
  pricePaise: number | null;
  imageUrl?: string | null;
  deadlineLabel: string;
  deadlineType: DeadlineType;
  dueDate: string;
  daysLeft: number;
  urgency: UrgencyStatus;
}

export interface DashboardStats {
  activePurchases: number;
  activeWarranties: number;
  expiringSoon: number;
}

export type PurchaseFilter = "all" | "returns" | "warranties" | "expired";
export type PurchaseSort = "soonest" | "newest";

const DEADLINE_TYPE_LABELS: Record<DeadlineType, string> = {
  return: "Return window",
  replacement: "Replacement window",
  warranty: "Warranty",
  extended_warranty: "Extended warranty",
  custom: "Custom deadline",
};

export function getDeadlineTypeLabel(
  type: DeadlineType,
  customLabel?: string | null
): string {
  return customLabel || DEADLINE_TYPE_LABELS[type] || type;
}

export function getTimeOfDayGreeting(
  timezone = "Asia/Kolkata",
  now: Date = new Date()
): string {
  const hourStr = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "numeric",
    hour12: false,
  }).format(now);
  const hour = Number(hourStr) % 24;
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  return "Good evening";
}

/**
 * Computes accurate dashboard statistics from persisted purchases and deadlines.
 */
export function computeDashboardStats(
  purchases: DashboardPurchaseItem[],
  timezone = "Asia/Kolkata",
  now: Date = new Date()
): DashboardStats {
  let activePurchases = 0;
  let activeWarranties = 0;
  let expiringSoon = 0;

  for (const purchase of purchases) {
    if (purchase.status !== "active") continue;
    activePurchases += 1;

    for (const dl of purchase.deadlines) {
      if (dl.status !== "open") continue;
      const daysLeft = computeDaysLeft(dl.due_date, timezone, now);
      if (daysLeft < 0) continue;

      if (dl.type === "warranty" || dl.type === "extended_warranty") {
        activeWarranties += 1;
      }
      if (daysLeft <= 14) {
        expiringSoon += 1;
      }
    }
  }

  return { activePurchases, activeWarranties, expiringSoon };
}

/**
 * Returns open, non-expired deadlines on active purchases for Needs Attention,
 * prioritizing return/replacement windows and soonest urgency.
 */
export function getNeedsAttentionDeadlines(
  purchases: DashboardPurchaseItem[],
  timezone = "Asia/Kolkata",
  now: Date = new Date(),
  limit = 5
): AttentionCardItem[] {
  const items: AttentionCardItem[] = [];

  for (const purchase of purchases) {
    if (purchase.status !== "active") continue;
    for (const dl of purchase.deadlines) {
      if (dl.status !== "open") continue;
      const daysLeft = computeDaysLeft(dl.due_date, timezone, now);
      if (daysLeft < 0) continue;

      items.push({
        purchaseId: purchase.id,
        deadlineId: dl.id,
        productName: purchase.product_name,
        seller: purchase.seller,
        pricePaise: purchase.price_paise,
        imageUrl: purchase.image_url,
        deadlineLabel: getDeadlineTypeLabel(dl.type, dl.label),
        deadlineType: dl.type,
        dueDate: dl.due_date,
        daysLeft,
        urgency: deriveDeadlineStatus(daysLeft, dl.status),
      });
    }
  }

  items.sort((a, b) => {
    const aIsReturn = a.deadlineType === "return" || a.deadlineType === "replacement";
    const bIsReturn = b.deadlineType === "return" || b.deadlineType === "replacement";

    // Returns/replacements first when due soon (<= 14d), then by daysLeft ascending
    const aPriority = aIsReturn && a.daysLeft <= 14 ? 0 : a.daysLeft <= 14 ? 1 : aIsReturn ? 2 : 3;
    const bPriority = bIsReturn && b.daysLeft <= 14 ? 0 : b.daysLeft <= 14 ? 1 : bIsReturn ? 2 : 3;
    if (aPriority !== bPriority) return aPriority - bPriority;

    if (a.daysLeft !== b.daysLeft) return a.daysLeft - b.daysLeft;
    return a.dueDate.localeCompare(b.dueDate);
  });

  return items.slice(0, limit);
}

/**
 * Validates and normalizes search/filter query parameters.
 */
export function parsePurchaseListParams(raw: {
  q?: string | null;
  filter?: string | null;
  sort?: string | null;
}): { q: string; filter: PurchaseFilter; sort: PurchaseSort } {
  const q = (raw.q ?? "").trim().slice(0, 100);
  const filter: PurchaseFilter =
    raw.filter === "returns" ||
    raw.filter === "warranties" ||
    raw.filter === "expired"
      ? raw.filter
      : "all";
  const sort: PurchaseSort = raw.sort === "newest" ? "newest" : "soonest";
  return { q, filter, sort };
}

/**
 * Filters and sorts purchases for the /purchases list screen.
 */
export function filterAndSortPurchases(
  purchases: DashboardPurchaseItem[],
  params: { q: string; filter: PurchaseFilter; sort: PurchaseSort },
  timezone = "Asia/Kolkata",
  now: Date = new Date()
): DashboardPurchaseItem[] {
  const query = params.q.toLowerCase();

  const filtered = purchases.filter((p) => {
    if (query) {
      const nameMatch = p.product_name.toLowerCase().includes(query);
      const sellerMatch = (p.seller ?? "").toLowerCase().includes(query);
      if (!nameMatch && !sellerMatch) return false;
    }

    if (params.filter === "all") return true;

    if (params.filter === "returns") {
      return p.deadlines.some(
        (d) =>
          d.status === "open" &&
          (d.type === "return" || d.type === "replacement") &&
          computeDaysLeft(d.due_date, timezone, now) >= 0
      );
    }

    if (params.filter === "warranties") {
      return p.deadlines.some(
        (d) =>
          d.status === "open" &&
          (d.type === "warranty" || d.type === "extended_warranty") &&
          computeDaysLeft(d.due_date, timezone, now) >= 0
      );
    }

    // expired
    return p.deadlines.some(
      (d) =>
        d.status === "expired" ||
        (d.status === "open" && computeDaysLeft(d.due_date, timezone, now) < 0)
    );
  });

  const getNearestOpenDueDate = (p: DashboardPurchaseItem): string | null => {
    const open = p.deadlines
      .filter(
        (d) =>
          d.status === "open" && computeDaysLeft(d.due_date, timezone, now) >= 0
      )
      .sort((a, b) => a.due_date.localeCompare(b.due_date));
    return open[0]?.due_date ?? null;
  };

  return [...filtered].sort((a, b) => {
    if (params.sort === "newest") {
      return b.created_at.localeCompare(a.created_at);
    }
    const aDue = getNearestOpenDueDate(a);
    const bDue = getNearestOpenDueDate(b);
    if (aDue && bDue) return aDue.localeCompare(bDue);
    if (aDue && !bDue) return -1;
    if (!aDue && bDue) return 1;
    return b.created_at.localeCompare(a.created_at);
  });
}

