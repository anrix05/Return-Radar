import type { UrgencyStatus } from "@/components/ui/status-chip";

export type DeadlineType =
  | "return"
  | "replacement"
  | "warranty"
  | "extended_warranty"
  | "custom";

export type DeadlineStatus = "open" | "done" | "expired" | "dismissed";

export type DateBasis = "purchase_date" | "delivery_date" | "custom";

export type ConfidenceLevel = "verified" | "provisional" | "unverified";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseIsoDate(iso: string): { year: number; month: number; day: number } {
  if (!ISO_DATE_RE.test(iso)) {
    throw new Error(`Invalid ISO date: ${iso}`);
  }
  const [y, m, d] = iso.split("-").map(Number);
  const probe = new Date(Date.UTC(y, m - 1, d));
  if (
    probe.getUTCFullYear() !== y ||
    probe.getUTCMonth() !== m - 1 ||
    probe.getUTCDate() !== d
  ) {
    throw new Error(`Calendar date does not exist: ${iso}`);
  }
  return { year: y, month: m, day: d };
}

function formatUtcParts(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  if ([4, 6, 9, 11].includes(month)) return 30;
  return 31;
}

/**
 * Adds a number of calendar days to an ISO date string (YYYY-MM-DD).
 */
export function addDays(isoDate: string, days: number): string {
  const { year, month, day } = parseIsoDate(isoDate);
  const dt = new Date(Date.UTC(year, month - 1, day + days));
  return formatUtcParts(
    dt.getUTCFullYear(),
    dt.getUTCMonth() + 1,
    dt.getUTCDate()
  );
}

/**
 * Adds a number of calendar months to an ISO date string (YYYY-MM-DD),
 * clamping to the end of the target month (e.g. Jan 31 + 1 month -> Feb 28/29).
 */
export function addMonths(isoDate: string, months: number): string {
  const { year, month, day } = parseIsoDate(isoDate);
  const totalMonths = year * 12 + (month - 1) + months;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = (totalMonths % 12) + 1;
  const clampedDay = Math.min(day, daysInMonth(targetYear, targetMonth));
  return formatUtcParts(targetYear, targetMonth, clampedDay);
}

/**
 * Returns today's YYYY-MM-DD date in the given IANA timezone (default Asia/Kolkata).
 */
export function getTodayInTimezone(
  timezone = "Asia/Kolkata",
  now: Date = new Date()
): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;

  if (!year || !month || !day) {
    throw new Error(`Could not resolve date in timezone ${timezone}`);
  }
  return `${year}-${month}-${day}`;
}

/**
 * Computes integer days remaining: due_date minus today in the user's timezone.
 */
export function computeDaysLeft(
  dueDate: string,
  timezone = "Asia/Kolkata",
  now: Date = new Date()
): number {
  const todayIso = getTodayInTimezone(timezone, now);
  const due = parseIsoDate(dueDate);
  const today = parseIsoDate(todayIso);
  const dueMs = Date.UTC(due.year, due.month - 1, due.day);
  const todayMs = Date.UTC(today.year, today.month - 1, today.day);
  return Math.round((dueMs - todayMs) / 86_400_000);
}

/**
 * Derives UI urgency status:
 * - Done if status === 'done'
 * - Expired if days_left < 0 or status === 'expired'
 * - Urgent if days_left <= 3
 * - Soon if days_left <= 14
 * - Safe otherwise
 */
export function deriveDeadlineStatus(
  daysLeft: number,
  status: DeadlineStatus = "open"
): UrgencyStatus {
  if (status === "done") return "done";
  if (daysLeft < 0 || status === "expired") return "expired";
  if (daysLeft <= 3) return "urgent";
  if (daysLeft <= 14) return "soon";
  return "safe";
}

export interface CalculatePolicyDeadlineInput {
  purchaseDate: string;
  deliveryDate?: string | null;
  customStartDate?: string | null;
  dateBasis: DateBasis;
  durationDays: number | null;
  policyType: DeadlineType;
  timezone?: string;
  now?: Date;
}

export interface CalculatedPolicyDeadline {
  type: DeadlineType;
  dateBasis: DateBasis;
  startDate: string;
  dueDate: string;
  daysLeft: number;
}

/**
 * Resolves the start date for a given date basis, falling back from missing
 * deliveryDate to purchaseDate.
 */
export function resolveStartDate(
  dateBasis: DateBasis,
  purchaseDate: string,
  deliveryDate?: string | null,
  customStartDate?: string | null
): string {
  if (dateBasis === "custom" && customStartDate) {
    parseIsoDate(customStartDate);
    return customStartDate;
  }
  if (dateBasis === "delivery_date" && deliveryDate) {
    parseIsoDate(deliveryDate);
    return deliveryDate;
  }
  parseIsoDate(purchaseDate);
  return purchaseDate;
}

/**
 * Calculates a deadline from a policy duration in days.
 * Returns null when durationDays is null (never converts null to 0).
 */
export function calculatePolicyDeadline(
  input: CalculatePolicyDeadlineInput
): CalculatedPolicyDeadline | null {
  if (input.durationDays === null) {
    return null;
  }
  const startDate = resolveStartDate(
    input.dateBasis,
    input.purchaseDate,
    input.deliveryDate,
    input.customStartDate
  );
  const dueDate = addDays(startDate, input.durationDays);
  const daysLeft = computeDaysLeft(
    dueDate,
    input.timezone ?? "Asia/Kolkata",
    input.now ?? new Date()
  );

  return {
    type: input.policyType,
    dateBasis: input.dateBasis,
    startDate,
    dueDate,
    daysLeft,
  };
}

