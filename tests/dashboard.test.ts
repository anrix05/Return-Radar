import { describe, it, expect } from "vitest";
import {
  computeDashboardStats,
  filterAndSortPurchases,
  getNeedsAttentionDeadlines,
  type DashboardPurchaseItem,
} from "@/lib/dashboard";

const NOW = new Date("2026-11-27T10:00:00Z"); // 2026-11-27 in IST
const TZ = "Asia/Kolkata";

const SAMPLE_PURCHASES: DashboardPurchaseItem[] = [
  {
    id: "p1",
    product_name: "Sony Headphones",
    seller: "Amazon India",
    price_paise: 2499000,
    purchase_date: "2026-11-25",
    status: "active",
    created_at: "2026-11-25T10:00:00Z",
    deadlines: [
      {
        id: "d1",
        type: "return",
        label: "Return window",
        due_date: "2026-11-30", // 3 days left
        status: "open",
      },
      {
        id: "d2",
        type: "warranty",
        label: "Manufacturer warranty",
        due_date: "2027-11-25", // 363 days left
        status: "open",
      },
    ],
  },
  {
    id: "p2",
    product_name: "Running Shoes",
    seller: "Myntra",
    price_paise: 399900,
    purchase_date: "2026-11-20",
    status: "active",
    created_at: "2026-11-20T10:00:00Z",
    deadlines: [
      {
        id: "d3",
        type: "return",
        label: "Return window",
        due_date: "2026-11-25", // -2 days (expired)
        status: "open",
      },
    ],
  },
  {
    id: "p3",
    product_name: "Desk Lamp",
    seller: "Flipkart",
    price_paise: 129900,
    purchase_date: "2026-11-26",
    status: "returned",
    created_at: "2026-11-26T10:00:00Z",
    deadlines: [
      {
        id: "d4",
        type: "replacement",
        label: "Replacement window",
        due_date: "2026-11-29",
        status: "dismissed",
      },
    ],
  },
  {
    id: "p4",
    product_name: "Blender",
    seller: "Croma",
    price_paise: 299900,
    purchase_date: "2026-11-26",
    status: "active",
    created_at: "2026-11-26T12:00:00Z",
    deadlines: [
      {
        id: "d5",
        type: "warranty",
        label: "Manufacturer warranty",
        due_date: "2026-11-28", // 1 day left (warranty)
        status: "open",
      },
      {
        id: "d6",
        type: "return",
        label: "Return window",
        due_date: "2026-11-29", // 2 days left (return)
        status: "done", // completed, should be excluded
      },
    ],
  },
];

describe("computeDashboardStats", () => {
  it("counts active purchases, active warranties, and expiring soon accurately", () => {
    const stats = computeDashboardStats(SAMPLE_PURCHASES, TZ, NOW);
    expect(stats.activePurchases).toBe(3); // p1, p2, p4 (p3 is returned)
    expect(stats.activeWarranties).toBe(2); // d2 (p1), d5 (p4)
    expect(stats.expiringSoon).toBe(2); // d1 (3d), d5 (1d); d3 is expired, d4 dismissed, d6 done
  });
});

describe("getNeedsAttentionDeadlines", () => {
  it("prioritizes open return/replacement deadlines first, excludes done/dismissed/expired", () => {
    const attention = getNeedsAttentionDeadlines(SAMPLE_PURCHASES, TZ, NOW, 5);
    expect(attention.map((a) => a.deadlineId)).toEqual(["d1", "d5", "d2"]);
  });
});

describe("filterAndSortPurchases", () => {
  it("searches by product name and seller case-insensitively", () => {
    const byProduct = filterAndSortPurchases(
      SAMPLE_PURCHASES,
      { q: "sony", filter: "all", sort: "soonest" },
      TZ,
      NOW
    );
    expect(byProduct.map((p) => p.id)).toEqual(["p1"]);

    const bySeller = filterAndSortPurchases(
      SAMPLE_PURCHASES,
      { q: "myntra", filter: "all", sort: "soonest" },
      TZ,
      NOW
    );
    expect(bySeller.map((p) => p.id)).toEqual(["p2"]);
  });

  it("combines filters and sorting accurately", () => {
    const returnsOnly = filterAndSortPurchases(
      SAMPLE_PURCHASES,
      { q: "", filter: "returns", sort: "soonest" },
      TZ,
      NOW
    );
    expect(returnsOnly.map((p) => p.id)).toEqual(["p1"]);

    const warrantiesOnly = filterAndSortPurchases(
      SAMPLE_PURCHASES,
      { q: "", filter: "warranties", sort: "soonest" },
      TZ,
      NOW
    );
    expect(warrantiesOnly.map((p) => p.id)).toEqual(["p4", "p1"]);

    const expiredOnly = filterAndSortPurchases(
      SAMPLE_PURCHASES,
      { q: "", filter: "expired", sort: "soonest" },
      TZ,
      NOW
    );
    expect(expiredOnly.map((p) => p.id)).toEqual(["p2"]);

    const newestAll = filterAndSortPurchases(
      SAMPLE_PURCHASES,
      { q: "", filter: "all", sort: "newest" },
      TZ,
      NOW
    );
    expect(newestAll.map((p) => p.id)).toEqual(["p4", "p3", "p1", "p2"]);
  });
});

