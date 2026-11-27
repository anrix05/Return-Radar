import { describe, it, expect } from "vitest";
import { buildReminderSchedule, localTimeToUtcIso } from "@/lib/reminders";
import { parseOffsetsCsv, settingsSchema } from "@/lib/validators/settings";

describe("localTimeToUtcIso", () => {
  it("computes 09:00 Asia/Kolkata (+05:30) as 03:30 UTC", () => {
    expect(localTimeToUtcIso("2026-11-30", 9, 0, "Asia/Kolkata")).toBe(
      "2026-11-30T03:30:00.000Z"
    );
  });

  it("handles DST transitions in America/New_York", () => {
    // Winter (EST, UTC-5): 09:00 -> 14:00 UTC
    expect(localTimeToUtcIso("2026-01-15", 9, 0, "America/New_York")).toBe(
      "2026-01-15T14:00:00.000Z"
    );
    // Summer (EDT, UTC-4): 09:00 -> 13:00 UTC
    expect(localTimeToUtcIso("2026-07-15", 9, 0, "America/New_York")).toBe(
      "2026-07-15T13:00:00.000Z"
    );
  });
});

describe("buildReminderSchedule", () => {
  it("generates return offsets (3, 1, 0) for open return deadlines", () => {
    const rows = buildReminderSchedule({
      deadlineId: "d1",
      userId: "u1",
      deadlineType: "return",
      dueDate: "2026-12-10",
      status: "open",
      timezone: "Asia/Kolkata",
      emailEnabled: true,
      pushEnabled: true,
      returnOffsets: [3, 1, 0],
      warrantyOffsets: [30, 7],
      now: new Date("2026-12-01T00:00:00Z"),
    });

    expect(rows.length).toBe(6); // 3 offsets * 2 channels
    expect(rows.map((r) => r.remind_at)).toEqual([
      "2026-12-07T03:30:00.000Z",
      "2026-12-07T03:30:00.000Z",
      "2026-12-09T03:30:00.000Z",
      "2026-12-09T03:30:00.000Z",
      "2026-12-10T03:30:00.000Z",
      "2026-12-10T03:30:00.000Z",
    ]);
  });

  it("schedules nearest sensible reminder when all offsets are in the past but due date is today", () => {
    const now = new Date("2026-12-10T06:00:00Z"); // 11:30 IST (past 09:00 IST)
    const rows = buildReminderSchedule({
      deadlineId: "d1",
      userId: "u1",
      deadlineType: "return",
      dueDate: "2026-12-10",
      status: "open",
      timezone: "Asia/Kolkata",
      emailEnabled: true,
      pushEnabled: false,
      returnOffsets: [3, 1, 0],
      warrantyOffsets: [30, 7],
      now,
    });

    expect(rows.length).toBe(1);
    expect(new Date(rows[0].remind_at).getTime()).toBeGreaterThan(now.getTime());
  });

  it("never schedules reminders for done, dismissed, or expired deadlines", () => {
    for (const status of ["done", "dismissed", "expired"] as const) {
      const rows = buildReminderSchedule({
        deadlineId: "d1",
        userId: "u1",
        deadlineType: "warranty",
        dueDate: "2027-01-01",
        status,
        timezone: "Asia/Kolkata",
        emailEnabled: true,
        pushEnabled: true,
        returnOffsets: [3, 1, 0],
        warrantyOffsets: [30, 7],
        now: new Date("2026-12-01T00:00:00Z"),
      });
      expect(rows).toEqual([]);
    }
  });
});

describe("settings validation", () => {
  it("validates offsets max 5 values between 0 and 365", () => {
    expect(parseOffsetsCsv("3, 1, 0")).toEqual([3, 1, 0]);
    expect(() => parseOffsetsCsv("1,2,3,4,5,6")).toThrow();
    expect(() => parseOffsetsCsv("400")).toThrow();
    expect(
      settingsSchema.safeParse({
        timezone: "Asia/Kolkata",
        email_reminders: true,
        push_reminders: false,
        return_offsets: [3, 1, 0],
        warranty_offsets: [30, 7],
      }).success
    ).toBe(true);
  });
});

