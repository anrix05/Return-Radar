import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  MAX_DOCUMENT_SIZE_BYTES,
  detectValidatedFileType,
  sanitizeDisplayFilename,
} from "@/lib/file-validation";

const uploadMetaSchema = z.object({
  purchaseId: z.string().uuid("Invalid purchase ID."),
  docType: z
    .enum(["invoice", "warranty_card", "receipt", "other"])
    .default("invoice"),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json(
      { error: "Invalid multipart form data." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  const metaParsed = uploadMetaSchema.safeParse({
    purchaseId: formData.get("purchaseId"),
    docType: formData.get("docType") ?? "invoice",
  });

  if (!metaParsed.success) {
    return NextResponse.json(
      { error: metaParsed.error.issues[0]?.message ?? "Invalid metadata." },
      { status: 400 }
    );
  }

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "File is required." }, { status: 400 });
  }

  if (file.size === 0) {
    return NextResponse.json(
      { error: "Uploaded file is empty." },
      { status: 400 }
    );
  }

  if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
    return NextResponse.json(
      { error: "File must be 10 MB or smaller." },
      { status: 413 }
    );
  }

  // Verify purchase ownership before accepting file into storage
  const { data: purchase, error: purchaseErr } = await supabase
    .from("purchases")
    .select("id")
    .eq("id", metaParsed.data.purchaseId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (purchaseErr || !purchase) {
    return NextResponse.json(
      { error: "Purchase not found." },
      { status: 404 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  const detected = detectValidatedFileType(bytes);

  if (!detected) {
    return NextResponse.json(
      {
        error:
          "Unsupported or invalid file format. Only valid JPG, PNG, WebP, or PDF files are allowed.",
      },
      { status: 400 }
    );
  }

  const storagePath = `${user.id}/${purchase.id}/${crypto.randomUUID()}.${detected.ext}`;
  const displayFilename = sanitizeDisplayFilename(file.name);

  const { error: uploadErr } = await supabase.storage
    .from("documents")
    .upload(storagePath, bytes, {
      contentType: detected.mimeType,
      upsert: false,
    });

  if (uploadErr) {
    return NextResponse.json(
      { error: `Upload failed: ${uploadErr.message}` },
      { status: 500 }
    );
  }

  const { data: docRecord, error: dbErr } = await supabase
    .from("documents")
    .insert({
      purchase_id: purchase.id,
      user_id: user.id,
      storage_path: storagePath,
      doc_type: metaParsed.data.docType,
      mime_type: detected.mimeType,
      size_bytes: bytes.length,
      original_filename: displayFilename,
    })
    .select()
    .single();

  if (dbErr || !docRecord) {
    // Roll back storage object to avoid orphaned files
    await supabase.storage.from("documents").remove([storagePath]);
    return NextResponse.json(
      { error: dbErr?.message ?? "Failed to record document." },
      { status: 500 }
    );
  }

  return NextResponse.json({ document: docRecord }, { status: 201 });
}

