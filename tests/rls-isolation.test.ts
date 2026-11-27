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

const runRls = Boolean(url && anonKey && serviceKey && process.env.RUN_RLS_TESTS === "1");

describe.skipIf(!runRls)("Two-user RLS isolation", () => {
  it("prevents User B from reading, updating, or deleting User A data", async () => {
    const admin = createClient(url!, serviceKey!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const emailA = `rls-a-${suffix}@example.com`;
    const emailB = `rls-b-${suffix}@example.com`;
    const password = "TestPassword123!";

    let userAId = "";
    let userBId = "";

    try {
      const { data: createdA, error: errA } = await admin.auth.admin.createUser({
        email: emailA,
        password,
        email_confirm: true,
        user_metadata: { full_name: "User A" },
      });
      expect(errA).toBeNull();
      userAId = createdA.user!.id;

      const { data: createdB, error: errB } = await admin.auth.admin.createUser({
        email: emailB,
        password,
        email_confirm: true,
        user_metadata: { full_name: "User B" },
      });
      expect(errB).toBeNull();
      userBId = createdB.user!.id;

      const clientA = createClient(url!, anonKey!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const clientB = createClient(url!, anonKey!, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      const { error: signA } = await clientA.auth.signInWithPassword({
        email: emailA,
        password,
      });
      expect(signA).toBeNull();

      const { error: signB } = await clientB.auth.signInWithPassword({
        email: emailB,
        password,
      });
      expect(signB).toBeNull();

      // 1. Profile trigger created own profile & User B cannot read User A's profile
      const { data: profA, error: profAErr } = await clientA
        .from("profiles")
        .select("*")
        .eq("id", userAId)
        .single();
      expect(profAErr).toBeNull();
      expect(profA?.id).toBe(userAId);
      expect(profA?.timezone).toBe("Asia/Kolkata");

      const { data: profAAsB } = await clientB
        .from("profiles")
        .select("*")
        .eq("id", userAId);
      expect(profAAsB).toEqual([]);

      // 2. User A creates a purchase & deadline
      const { data: purchaseA, error: pErr } = await clientA
        .from("purchases")
        .insert({
          user_id: userAId,
          product_name: "Test Headphones",
          seller: "Amazon India",
          price_paise: 199900,
          purchase_date: "2026-11-27",
        })
        .select()
        .single();
      expect(pErr).toBeNull();
      expect(purchaseA?.id).toBeTruthy();

      const { data: deadlineA, error: dErr } = await clientA
        .from("deadlines")
        .insert({
          purchase_id: purchaseA!.id,
          user_id: userAId,
          type: "return",
          start_date: "2026-11-27",
          due_date: "2026-12-07",
          from_preset: true,
        })
        .select()
        .single();
      expect(dErr).toBeNull();
      expect(deadlineA?.id).toBeTruthy();

      // 3. User B cannot see, update, or delete User A's purchase or deadline
      const { data: pAsB } = await clientB
        .from("purchases")
        .select("*")
        .eq("id", purchaseA!.id);
      expect(pAsB).toEqual([]);

      const { data: dAsB } = await clientB
        .from("deadlines")
        .select("*")
        .eq("id", deadlineA!.id);
      expect(dAsB).toEqual([]);

      const { data: updAsB } = await clientB
        .from("purchases")
        .update({ product_name: "Hacked" })
        .eq("id", purchaseA!.id)
        .select();
      expect(updAsB).toEqual([]);

      const { data: delAsB } = await clientB
        .from("purchases")
        .delete()
        .eq("id", purchaseA!.id)
        .select();
      expect(delAsB).toEqual([]);

      // 4. User B cannot insert a row spoofing user_id = userAId
      const { error: spoofErr } = await clientB.from("purchases").insert({
        user_id: userAId,
        product_name: "Spoofed",
        purchase_date: "2026-11-27",
      });
      expect(spoofErr).not.toBeNull();
    } finally {
      if (userAId) await admin.auth.admin.deleteUser(userAId);
      if (userBId) await admin.auth.admin.deleteUser(userBId);
    }
  }, 30000);
});

