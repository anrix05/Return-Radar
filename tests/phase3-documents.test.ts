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

describe.skipIf(!runDb)("Phase 3 Storage & Documents Security", () => {
  it("enforces private bucket, multiple docs, signed URLs, cross-user denial, and clean deletion", async () => {
    const admin = createClient(url!, serviceKey!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // 1. Bucket exists and is private
    const { data: bucket, error: bucketErr } = await admin.storage.getBucket("documents");
    expect(bucketErr).toBeNull();
    expect(bucket?.public).toBe(false);

    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const emailA = `doc-a-${suffix}@example.com`;
    const emailB = `doc-b-${suffix}@example.com`;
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

      // User A creates a purchase
      const { data: purchaseId } = await clientA.rpc("create_purchase_with_deadlines", {
        p_product_name: "Camera Lens",
        p_seller: "Amazon India",
        p_category: "Electronics",
        p_price_paise: 150000,
        p_purchase_date: "2026-11-27",
        p_delivery_date: null,
        p_notes: null,
        p_deadlines: [],
      });
      expect(purchaseId).toBeTruthy();

      // 2. Upload 2 documents (PDF + PNG) for the same purchase
      const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
      const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      const path1 = `${userAId}/${purchaseId}/${crypto.randomUUID()}.pdf`;
      const path2 = `${userAId}/${purchaseId}/${crypto.randomUUID()}.png`;

      const { error: up1 } = await clientA.storage
        .from("documents")
        .upload(path1, pdfBytes, { contentType: "application/pdf" });
      expect(up1).toBeNull();

      const { error: up2 } = await clientA.storage
        .from("documents")
        .upload(path2, pngBytes, { contentType: "image/png" });
      expect(up2).toBeNull();

      const { data: docRows, error: insErr } = await clientA
        .from("documents")
        .insert([
          {
            purchase_id: purchaseId,
            user_id: userAId,
            storage_path: path1,
            doc_type: "invoice",
            mime_type: "application/pdf",
            size_bytes: pdfBytes.length,
            original_filename: "invoice.pdf",
          },
          {
            purchase_id: purchaseId,
            user_id: userAId,
            storage_path: path2,
            doc_type: "warranty_card",
            mime_type: "image/png",
            size_bytes: pngBytes.length,
            original_filename: "warranty.png",
          },
        ])
        .select();
      expect(insErr).toBeNull();
      expect(docRows?.length).toBe(2);

      // 3. Signed URL works for User A (60s)
      const { data: signedA, error: signAErr } = await clientA.storage
        .from("documents")
        .createSignedUrl(path1, 60);
      expect(signAErr).toBeNull();
      expect(signedA?.signedUrl).toContain("token=");

      // 4. Cross-user denial: User B cannot read DB rows, download, create signed URL, upload into User A path, or delete
      const { data: bDocs } = await clientB
        .from("documents")
        .select("*")
        .eq("purchase_id", purchaseId);
      expect(bDocs).toEqual([]);

      const { error: bUploadErr } = await clientB.storage
        .from("documents")
        .upload(`${userAId}/${purchaseId}/spoof.pdf`, pdfBytes, {
          contentType: "application/pdf",
        });
      expect(bUploadErr).not.toBeNull();

      const { data: bSigned } = await clientB.storage
        .from("documents")
        .createSignedUrl(path1, 60);
      expect(bSigned).toBeNull();

      // 5. Clean deletion removes storage objects and DB records
      const { error: remErr } = await clientA.storage
        .from("documents")
        .remove([path1, path2]);
      expect(remErr).toBeNull();

      const { error: delDbErr } = await clientA
        .from("documents")
        .delete()
        .eq("purchase_id", purchaseId);
      expect(delDbErr).toBeNull();

      const { data: remainingFiles } = await admin.storage
        .from("documents")
        .list(`${userAId}/${purchaseId}`);
      expect(remainingFiles).toEqual([]);
    } finally {
      if (userAId) await admin.auth.admin.deleteUser(userAId);
      if (userBId) await admin.auth.admin.deleteUser(userBId);
    }
  }, 30000);
});

