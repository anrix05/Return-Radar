import type { SupabaseClient } from "@supabase/supabase-js";
import type { DeadlineStatus, DeadlineType } from "@/lib/deadlines";

export type ReminderChannel = "email" | "push";

export interface ReminderRowInput {
  deadline_id: string;
  user_id: string;
  remind_at: string;
  channel: ReminderChannel;
  status: "pending";
}

/**
 * Converts a local calendar date (YYYY-MM-DD) and wall-clock time (e.g. 09:00)
 * in the given IANA timezone into a UTC ISO string, handling DST transitions accurately.
 */
export function localTimeToUtcIso(
  isoDate: string,
  hour = 9,
  minute = 0,
  timezone = "Asia/Kolkata"
): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) {
    throw new Error(`Invalid ISO date: ${isoDate}`);
  }

  // Initial UTC guess for the wall-clock time
  const utcGuess = new Date(Date.UTC(y, m - 1, d, hour, minute, 0, 0));

  const getParts = (date: Date) => {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(date);

    const num = (type: string) =>
      Number(parts.find((p) => p.type === type)?.value ?? 0);

    return {
      year: num("year"),
      month: num("month"),
      day: num("day"),
      hour: num("hour") % 24,
      minute: num("minute"),
    };
  };

  // Two-pass convergence handles DST transitions cleanly
  let candidate = utcGuess;
  for (let i = 0; i < 2; i++) {
    const local = getParts(candidate);
    const localAsUtcMs = Date.UTC(
      local.year,
      local.month - 1,
      local.day,
      local.hour,
      local.minute,
      0,
      0
    );
    const targetAsUtcMs = Date.UTC(y, m - 1, d, hour, minute, 0, 0);
    const diffMs = targetAsUtcMs - localAsUtcMs;
    if (diffMs === 0) break;
    candidate = new Date(candidate.getTime() + diffMs);
  }

  return candidate.toISOString();
}

function addDaysIso(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = String(dt.getUTCFullYear()).padStart(4, "0");
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export interface BuildReminderScheduleInput {
  deadlineId: string;
  userId: string;
  deadlineType: DeadlineType;
  dueDate: string;
  status: DeadlineStatus;
  timezone: string;
  emailEnabled: boolean;
  pushEnabled: boolean;
  returnOffsets: number[];
  warrantyOffsets: number[];
  now?: Date;
}

/**
 * Generates reminder rows at 09:00 in the user's timezone for an open deadline.
 * If all offsets have already passed while the deadline is still today or in the future,
 * schedules the nearest sensible reminder instead of skipping silently.
 */
export function buildReminderSchedule(
  input: BuildReminderScheduleInput
): ReminderRowInput[] {
  if (input.status !== "open") return [];

  const channels: ReminderChannel[] = [];
  if (input.emailEnabled) channels.push("email");
  if (input.pushEnabled) channels.push("push");
  if (channels.length === 0) return [];

  const now = input.now ?? new Date();
  const isWarranty =
    input.deadlineType === "warranty" ||
    input.deadlineType === "extended_warranty";
  const rawOffsets = isWarranty ? input.warrantyOffsets : input.returnOffsets;
  const uniqueOffsets = Array.from(new Set(rawOffsets)).sort((a, b) => b - a);
  if (uniqueOffsets.length === 0) return [];

  const futureRemindAts: string[] = [];
  for (const offsetDays of uniqueOffsets) {
    const remindDate = addDaysIso(input.dueDate, -offsetDays);
    const remindAtIso = localTimeToUtcIso(remindDate, 9, 0, input.timezone);
    if (new Date(remindAtIso).getTime() > now.getTime()) {
      futureRemindAts.push(remindAtIso);
    }
  }

  // If all offsets passed, check if the due date itself hasn't ended yet
  if (futureRemindAts.length === 0) {
    const endOfDueDayUtc = localTimeToUtcIso(
      input.dueDate,
      23,
      59,
      input.timezone
    );
    if (new Date(endOfDueDayUtc).getTime() > now.getTime()) {
      // Schedule nearest sensible reminder (next minute)
      const nearest = new Date(now.getTime() + 60_000);
      nearest.setSeconds(0, 0);
      futureRemindAts.push(nearest.toISOString());
    }
  }

  const dedupedAts = Array.from(new Set(futureRemindAts));
  const rows: ReminderRowInput[] = [];
  for (const remindAt of dedupedAts) {
    for (const channel of channels) {
      rows.push({
        deadline_id: input.deadlineId,
        user_id: input.userId,
        remind_at: remindAt,
        channel,
        status: "pending",
      });
    }
  }

  return rows;
}

/**
 * Syncs reminders for all deadlines of a purchase (or all open purchases of a user).
 * Inserts missing reminders (ignoring duplicates) and cancels obsolete pending ones.
 */
export async function syncRemindersForPurchase(
  supabase: SupabaseClient,
  userId: string,
  purchaseId: string
): Promise<void> {
  const [{ data: profile }, { data: purchase }, { data: deadlines }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select(
          "timezone, email_reminders, push_reminders, return_offsets, warranty_offsets"
        )
        .eq("id", userId)
        .single(),
      supabase
        .from("purchases")
        .select("id, status")
        .eq("id", purchaseId)
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("deadlines")
        .select("id, type, due_date, status")
        .eq("purchase_id", purchaseId)
        .eq("user_id", userId),
    ]);

  if (!profile || !purchase) return;

  const dlList = deadlines ?? [];
  if (dlList.length === 0) return;

  const dlIds = dlList.map((d) => d.id);

  if (purchase.status !== "active") {
    await supabase
      .from("reminders")
      .update({ status: "cancelled" })
      .in("deadline_id", dlIds)
      .eq("user_id", userId)
      .eq("status", "pending");
    return;
  }

  const desiredRows: ReminderRowInput[] = [];
  for (const dl of dlList) {
    const rows = buildReminderSchedule({
      deadlineId: dl.id,
      userId,
      deadlineType: dl.type as DeadlineType,
      dueDate: dl.due_date,
      status: dl.status as DeadlineStatus,
      timezone: profile.timezone ?? "Asia/Kolkata",
      emailEnabled: Boolean(profile.email_reminders),
      pushEnabled: Boolean(profile.push_reminders),
      returnOffsets: profile.return_offsets ?? [3, 1, 0],
      warrantyOffsets: profile.warranty_offsets ?? [30, 7],
    });
    desiredRows.push(...rows);
  }

  // Cancel pending reminders that are no longer desired
  const { data: existingPending } = await supabase
    .from("reminders")
    .select("id, deadline_id, remind_at, channel")
    .in("deadline_id", dlIds)
    .eq("user_id", userId)
    .eq("status", "pending");

  const desiredKeys = new Set(
    desiredRows.map(
      (r) =>
        `${r.deadline_id}::${new Date(r.remind_at).toISOString()}::${r.channel}`
    )
  );

  const toCancelIds = (existingPending ?? [])
    .filter(
      (r) =>
        !desiredKeys.has(
          `${r.deadline_id}::${new Date(r.remind_at).toISOString()}::${r.channel}`
        )
    )
    .map((r) => r.id);

  if (toCancelIds.length > 0) {
    await supabase
      .from("reminders")
      .update({ status: "cancelled" })
      .in("id", toCancelIds)
      .eq("user_id", userId);
  }

  if (desiredRows.length > 0) {
    await supabase.from("reminders").upsert(desiredRows, {
      onConflict: "deadline_id,remind_at,channel",
      ignoreDuplicates: true,
    });
  }
}

/**
 * Cancels all pending reminders for specific deadline IDs.
 */
export async function cancelRemindersForDeadlines(
  supabase: SupabaseClient,
  userId: string,
  deadlineIds: string[]
): Promise<void> {
  if (deadlineIds.length === 0) return;
  await supabase
    .from("reminders")
    .update({ status: "cancelled" })
    .in("deadline_id", deadlineIds)
    .eq("user_id", userId)
    .eq("status", "pending");
}

