import { describe, it, expect } from "vitest";
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";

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

describe.skipIf(!runDb)("Phase 5 DB: atomic reminder claiming, stale recovery, and push RLS", () => {
  it("claims due reminders atomically, recovers stale processing rows, and enforces push_subscriptions RLS", async () => {
    const admin = createClient(url!, serviceKey!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const emailA = `rem-a-${suffix}@example.com`;
    const emailB = `rem-b-${suffix}@example.com`;
    const password = "TestPassword123!";
    let userAId = "";
    let userBId = "";

    try {
      const { data: uA } = await admin.auth.admin.createUser({
        email: emailA,
        password,
        email_confirm: true,
      });
      const { data: uB } = await admin.auth.admin.createUser({
        email: emailB,
        password,
        email_confirm: true,
      });
      userAId = uA.user!.id;
      userBId = uB.user!.id;

      const clientA = createClient(url!, anonKey!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const clientB = createClient(url!, anonKey!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      await clientA.auth.signInWithPassword({ email: emailA, password });
      await clientB.auth.signInWithPassword({ email: emailB, password });

      const { data: purchaseId } = await clientA.rpc("create_purchase_with_deadlines", {
        p_product_name: "Reminder Test Watch",
        p_seller: "Amazon India",
        p_category: "Electronics",
        p_price_paise: 99900,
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
            is_manual: false,
          },
        ],
      });

      const { data: dl } = await clientA
        .from("deadlines")
        .select("id")
        .eq("purchase_id", purchaseId)
        .single();

      const pastIso = new Date(Date.now() - 60_000).toISOString();
      const { data: rem, error: remErr } = await admin
        .from("reminders")
        .insert({
          deadline_id: dl!.id,
          user_id: userAId,
          remind_at: pastIso,
          channel: "email",
          status: "pending",
        })
        .select()
        .single();
      expect(remErr).toBeNull();

      // Concurrent claim calls: only one should claim the row
      const [claim1, claim2] = await Promise.all([
        admin.rpc("claim_due_reminders", { p_batch_size: 50 }),
        admin.rpc("claim_due_reminders", { p_batch_size: 50 }),
      ]);
      const claimed1 = (claim1.data ?? []).filter((r: { id: string }) => r.id === rem!.id);
      const claimed2 = (claim2.data ?? []).filter((r: { id: string }) => r.id === rem!.id);
      expect(claimed1.length + claimed2.length).toBe(1);

      // Simulate stale processing (> 10 minutes ago) -> should be reclaimed
      await admin
        .from("reminders")
        .update({
          status: "processing",
          claimed_at: new Date(Date.now() - 11 * 60_000).toISOString(),
        })
        .eq("id", rem!.id);

      const { data: reclaimed } = await admin.rpc("claim_due_reminders", {
        p_batch_size: 50,
      });
      const hit = (reclaimed ?? []).find((r: { id: string }) => r.id === rem!.id);
      expect(hit).toBeTruthy();
      expect(hit.attempts).toBe(2);

      // Normal authenticated user cannot call claim_due_reminders
      const { error: unauthClaim } = await clientA.rpc("claim_due_reminders", {
        p_batch_size: 10,
      });
      expect(unauthClaim).not.toBeNull();

      // push_subscriptions RLS isolation
      await clientA.from("push_subscriptions").insert({
        user_id: userAId,
        endpoint: `https://push.example.com/${suffix}`,
        p256dh: "key",
        auth: "auth",
      });
      const { data: bSubs } = await clientB
        .from("push_subscriptions")
        .select("*");
      expect(bSubs).toEqual([]);
    } finally {
      if (userAId) await admin.auth.admin.deleteUser(userAId);
      if (userBId) await admin.auth.admin.deleteUser(userBId);
    }
  }, 30000);
});

