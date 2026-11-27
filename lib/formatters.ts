import type { UrgencyStatus } from "@/components/ui/status-chip";

/**
 * Formats integer paise into Indian Rupee display string.
 */
export function formatInr(paise: number | null | undefined): string {
  if (paise == null) return "—";
  const rupees = paise / 100;
  const hasFraction = paise % 100 !== 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(rupees);
}

/**
 * Formats an ISO date string (YYYY-MM-DD) for display in India locale.
 */
export function formatShortDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/**
 * Derives UI urgency status from days remaining and stored deadline status.
 */
export function getUrgencyStatus(
  daysLeft: number,
  status: "open" | "done" | "expired" | "dismissed" = "open"
): UrgencyStatus {
  if (status === "done") return "done";
  if (daysLeft < 0 || status === "expired") return "expired";
  if (daysLeft <= 3) return "urgent";
  if (daysLeft <= 14) return "soon";
  return "safe";
}

