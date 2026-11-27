import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const uuidSchema = z.string().uuid("Invalid document ID.");
const SIGNED_URL_EXPIRY_SECONDS = 60;

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const idCheck = uuidSchema.safeParse(id);
  if (!idCheck.success) {
    return NextResponse.json({ error: "Invalid document ID." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: doc, error: docErr } = await supabase
    .from("documents")
    .select("id, storage_path, original_filename, mime_type")
    .eq("id", idCheck.data)
    .eq("user_id", user.id)
    .maybeSingle();

  if (docErr || !doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const isDownload = searchParams.get("download") === "1";

  const { data: signed, error: signErr } = await supabase.storage
    .from("documents")
    .createSignedUrl(doc.storage_path, SIGNED_URL_EXPIRY_SECONDS, {
      download: isDownload ? doc.original_filename : false,
    });

  if (signErr || !signed?.signedUrl) {
    return NextResponse.json(
      { error: signErr?.message ?? "Could not create signed URL." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    signedUrl: signed.signedUrl,
    expiresIn: SIGNED_URL_EXPIRY_SECONDS,
    mimeType: doc.mime_type,
    filename: doc.original_filename,
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const idCheck = uuidSchema.safeParse(id);
  if (!idCheck.success) {
    return NextResponse.json({ error: "Invalid document ID." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: doc, error: docErr } = await supabase
    .from("documents")
    .select("id, storage_path")
    .eq("id", idCheck.data)
    .eq("user_id", user.id)
    .maybeSingle();

  if (docErr || !doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  const { error: storageErr } = await supabase.storage
    .from("documents")
    .remove([doc.storage_path]);

  if (storageErr) {
    return NextResponse.json(
      { error: `Failed to delete file from storage: ${storageErr.message}` },
      { status: 500 }
    );
  }

  const { error: deleteErr } = await supabase
    .from("documents")
    .delete()
    .eq("id", doc.id)
    .eq("user_id", user.id);

  if (deleteErr) {
    return NextResponse.json(
      { error: `Failed to delete document record: ${deleteErr.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}

