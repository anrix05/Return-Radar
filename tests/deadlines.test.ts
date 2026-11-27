import { describe, it, expect } from "vitest";
import {
  addDays,
  addMonths,
  computeDaysLeft,
  deriveDeadlineStatus,
  calculatePolicyDeadline,
} from "@/lib/deadlines";

describe("date arithmetic", () => {
  it("handles month-end warranty arithmetic and leap years", () => {
    // 31 Jan + 1 month in non-leap year -> 28 Feb
    expect(addMonths("2025-01-31", 1)).toBe("2025-02-28");
    // 31 Jan + 1 month in leap year -> 29 Feb
    expect(addMonths("2024-01-31", 1)).toBe("2024-02-29");
    // 29 Feb 2024 + 12 months -> 28 Feb 2025
    expect(addMonths("2024-02-29", 12)).toBe("2025-02-28");
    // 31 Mar + 1 month -> 30 Apr
    expect(addMonths("2026-03-31", 1)).toBe("2026-04-30");
  });

  it("adds days across month and year transitions", () => {
    expect(addDays("2026-12-28", 7)).toBe("2027-01-04");
    expect(addDays("2024-02-27", 3)).toBe("2024-03-01");
  });
});

describe("Asia/Kolkata midnight boundary for daysLeft", () => {
  it("uses IST (+05:30) calendar date rather than UTC", () => {
    // 2026-11-27T18:29:59Z is 2026-11-27 23:59:59 IST
    const beforeMidnightIst = new Date("2026-11-27T18:29:59Z");
    expect(computeDaysLeft("2026-11-28", "Asia/Kolkata", beforeMidnightIst)).toBe(1);

    // 2026-11-27T18:30:01Z is 2026-11-28 00:00:01 IST
    const afterMidnightIst = new Date("2026-11-27T18:30:01Z");
    expect(computeDaysLeft("2026-11-28", "Asia/Kolkata", afterMidnightIst)).toBe(0);
  });
});

describe("deriveDeadlineStatus thresholds", () => {
  it("classifies 3, 14, 0, and -1 days accurately", () => {
    expect(deriveDeadlineStatus(-1)).toBe("expired");
    expect(deriveDeadlineStatus(0)).toBe("urgent");
    expect(deriveDeadlineStatus(3)).toBe("urgent");
    expect(deriveDeadlineStatus(4)).toBe("soon");
    expect(deriveDeadlineStatus(14)).toBe("soon");
    expect(deriveDeadlineStatus(15)).toBe("safe");
    expect(deriveDeadlineStatus(0, "done")).toBe("done");
  });
});

describe("calculatePolicyDeadline", () => {
  it("falls back to purchase_date when delivery_date is missing", () => {
    const result = calculatePolicyDeadline({
      purchaseDate: "2026-11-20",
      deliveryDate: null,
      dateBasis: "delivery_date",
      durationDays: 7,
      policyType: "replacement",
      timezone: "Asia/Kolkata",
      now: new Date("2026-11-20T10:00:00Z"),
    });
    expect(result).toEqual({
      type: "replacement",
      dateBasis: "delivery_date",
      startDate: "2026-11-20",
      dueDate: "2026-11-27",
      daysLeft: 7,
    });
  });

  it("uses delivery_date when provided and respects custom basis", () => {
    const delivered = calculatePolicyDeadline({
      purchaseDate: "2026-11-20",
      deliveryDate: "2026-11-23",
      dateBasis: "delivery_date",
      durationDays: 10,
      policyType: "return",
      timezone: "Asia/Kolkata",
      now: new Date("2026-11-23T10:00:00Z"),
    });
    expect(delivered?.startDate).toBe("2026-11-23");
    expect(delivered?.dueDate).toBe("2026-12-03");

    const custom = calculatePolicyDeadline({
      purchaseDate: "2026-11-20",
      deliveryDate: "2026-11-23",
      customStartDate: "2026-11-25",
      dateBasis: "custom",
      durationDays: 14,
      policyType: "return",
      timezone: "Asia/Kolkata",
      now: new Date("2026-11-25T10:00:00Z"),
    });
    expect(custom?.startDate).toBe("2026-11-25");
    expect(custom?.dueDate).toBe("2026-12-09");
  });

  it("returns null when policy duration is null", () => {
    const result = calculatePolicyDeadline({
      purchaseDate: "2026-11-20",
      dateBasis: "purchase_date",
      durationDays: null,
      policyType: "return",
    });
    expect(result).toBeNull();
  });
});

