import { describe, it, expect } from "vitest";
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";
import { getPolicyPreset } from "@/lib/policy-presets";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const runDb = Boolean(url && anonKey && serviceKey && process.env.RUN_DB_TESTS === "1");

describe.skipIf(!runDb)("Phase 2 DB: presets & atomic purchase RPCs", () => {
  it("verifies 9 provisional presets, duplicate prevention, unauthorized write block, and atomic RPCs", async () => {
    const admin = createClient(url!, serviceKey!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // 1. Verify all 9 presets exist with provisional status and null verified_at
    const { data: allPresets, error: presetsErr } = await admin
      .from("policy_presets")
      .select("*");
    expect(presetsErr).toBeNull();
    expect(allPresets?.length).toBe(9);
    for (const row of allPresets ?? []) {
      expect(row.confidence_level).toBe("provisional");
      expect(row.is_verified).toBe(false);
      expect(row.verified_at).toBeNull();
      expect(row.default_warranty_months).toBeNull();
      expect(row.source_url).toMatch(/^https:\/\//);
    }

    // 2. Duplicate preset prevention
    const { error: dupErr } = await admin.from("policy_presets").insert({
      seller: "amazon india",
      category: "electronics",
      replacement_days: 7,
      confidence_level: "provisional",
      is_verified: false,
    });
    expect(dupErr).not.toBeNull();

    // 3. Create temp user to test authenticated preset reads, blocked writes, and atomic RPC
    const email = `p2-${Date.now()}@example.com`;
    const password = "TestPassword123!";
    let userId = "";

    try {
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
      expect(createErr).toBeNull();
      userId = created.user!.id;

      const userClient = createClient(url!, anonKey!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const { error: signErr } = await userClient.auth.signInWithPassword({
        email,
        password,
      });
      expect(signErr).toBeNull();

      // Exact match
      const matched = await getPolicyPreset(userClient, "Amazon India", "Electronics");
      expect(matched?.replacement_days).toBe(7);
      expect(matched?.return_days).toBeNull();

      // Missing match returns null
      const missing = await getPolicyPreset(userClient, "Unknown Store", "Electronics");
      expect(missing).toBeNull();

      // Normal user cannot insert/modify presets
      const { error: writeErr } = await userClient.from("policy_presets").insert({
        seller: "Fake Store",
        category: "Electronics",
        return_days: 99,
      });
      expect(writeErr).not.toBeNull();

      // Atomic create RPC
      const { data: purchaseId, error: rpcErr } = await userClient.rpc(
        "create_purchase_with_deadlines",
        {
          p_product_name: "Atomic Test Phone",
          p_seller: "Flipkart",
          p_category: "Electronics",
          p_price_paise: 49999,
          p_purchase_date: "2026-11-27",
          p_delivery_date: null,
          p_notes: null,
          p_deadlines: [
            {
              type: "replacement",
              label: "Replacement window",
              start_date: "2026-11-27",
              due_date: "2026-12-04",
              status: "open",
              from_preset: true,
              date_basis: "purchase_date",
              source_url: "https://www.flipkart.com/pages/returnpolicy",
              confidence_level: "provisional",
              is_manual: false,
            },
          ],
        }
      );
      expect(rpcErr).toBeNull();
      expect(purchaseId).toBeTruthy();

      const { data: dlRows } = await userClient
        .from("deadlines")
        .select("*")
        .eq("purchase_id", purchaseId);
      expect(dlRows?.length).toBe(1);
      expect(dlRows?.[0]?.user_id).toBe(userId);
    } finally {
      if (userId) await admin.auth.admin.deleteUser(userId);
    }
  }, 30000);
});

