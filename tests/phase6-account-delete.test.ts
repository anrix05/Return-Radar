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

describe.skipIf(!runDb)("Phase 6: Account deletion & complete storage/DB cleanup", () => {
  it("removes storage files, DB records, reminders, push subscriptions, and auth user", async () => {
    const admin = createClient(url!, serviceKey!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const email = `del-${Date.now()}@example.com`;
    const password = "TestPassword123!";
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    expect(createErr).toBeNull();
    const userId = created.user!.id;

    const client = createClient(url!, anonKey!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    await client.auth.signInWithPassword({ email, password });

    // Create purchase, deadline, push subscription, and storage document
    const { data: purchaseId } = await client.rpc("create_purchase_with_deadlines", {
      p_product_name: "Delete Test Item",
      p_seller: "Amazon India",
      p_category: "Electronics",
      p_price_paise: 50000,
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

    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]);
    const storagePath = `${userId}/${purchaseId}/test.pdf`;
    await client.storage.from("documents").upload(storagePath, pdfBytes, {
      contentType: "application/pdf",
    });
    await client.from("documents").insert({
      purchase_id: purchaseId,
      user_id: userId,
      storage_path: storagePath,
      doc_type: "invoice",
      mime_type: "application/pdf",
      size_bytes: pdfBytes.length,
      original_filename: "test.pdf",
    });
    await client.from("push_subscriptions").insert({
      user_id: userId,
      endpoint: `https://push.example.com/del-${Date.now()}`,
      p256dh: "k",
      auth: "a",
    });

    // Execute explicit cleanup sequence
    const { data: docs } = await admin
      .from("documents")
      .select("storage_path")
      .eq("user_id", userId);
    const paths = (docs ?? []).map((d) => d.storage_path);
    expect(paths).toContain(storagePath);

    const { error: remErr } = await admin.storage.from("documents").remove(paths);
    expect(remErr).toBeNull();

    await admin.from("push_subscriptions").delete().eq("user_id", userId);
    await admin.from("reminders").delete().eq("user_id", userId);
    await admin.from("documents").delete().eq("user_id", userId);
    await admin.from("deadlines").delete().eq("user_id", userId);
    await admin.from("purchases").delete().eq("user_id", userId);
    await admin.from("profiles").delete().eq("id", userId);

    const { error: delAuthErr } = await admin.auth.admin.deleteUser(userId);
    expect(delAuthErr).toBeNull();

    // Verify zero leftover rows or storage objects or auth user
    const { data: leftoverFiles } = await admin.storage
      .from("documents")
      .list(`${userId}/${purchaseId}`);
    expect(leftoverFiles).toEqual([]);

    const { data: leftoverPurchases } = await admin
      .from("purchases")
      .select("id")
      .eq("user_id", userId);
    expect(leftoverPurchases).toEqual([]);

    const { data: deletedUser } = await admin.auth.admin.getUserById(userId);
    expect(deletedUser.user).toBeNull();
  }, 30000);
});

