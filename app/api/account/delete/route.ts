import { NextResponse } from "next/server";
import { createClient as createSupabaseJsClient } from "@supabase/supabase-js";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const deleteAccountSchema = z.object({
  confirm: z.literal("DELETE", {
    message: 'Type "DELETE" to confirm account deletion.',
  }),
  password: z.string().min(1).optional(),
});

const RECENT_AUTH_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = deleteAccountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid confirmation." },
      { status: 400 }
    );
  }

  // Enforce recent authentication or explicit password re-verification
  const lastSignInMs = user.last_sign_in_at
    ? new Date(user.last_sign_in_at).getTime()
    : 0;
  const isRecentlySignedIn =
    lastSignInMs > 0 && Date.now() - lastSignInMs <= RECENT_AUTH_WINDOW_MS;

  if (parsed.data.password && user.email) {
    const verifyClient = createSupabaseJsClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );
    const { error: reauthErr } = await verifyClient.auth.signInWithPassword({
      email: user.email,
      password: parsed.data.password,
    });
    if (reauthErr) {
      return NextResponse.json(
        { error: "Password verification failed. Please check your password." },
        { status: 401 }
      );
    }
  } else if (!isRecentlySignedIn) {
    return NextResponse.json(
      {
        error:
          "Please enter your password or sign in again before deleting your account.",
        code: "REAUTH_REQUIRED",
      },
      { status: 401 }
    );
  }

  const admin = createAdminClient();

  // 1. Explicitly delete all user files from private Supabase Storage
  const { data: docRows, error: docListErr } = await admin
    .from("documents")
    .select("storage_path")
    .eq("user_id", user.id);

  if (docListErr) {
    return NextResponse.json(
      { error: `Failed to list user documents: ${docListErr.message}` },
      { status: 500 }
    );
  }

  const pathsToDelete = new Set<string>(
    (docRows ?? []).map((d) => d.storage_path).filter(Boolean)
  );

  // Also scan storage folders under {user_id}/ to catch any stray objects
  const { data: topFolders } = await admin.storage
    .from("documents")
    .list(user.id, { limit: 1000 });

  for (const entry of topFolders ?? []) {
    if (!entry.id) {
      // Subfolder (purchase_id)
      const { data: nested } = await admin.storage
        .from("documents")
        .list(`${user.id}/${entry.name}`, { limit: 1000 });
      for (const file of nested ?? []) {
        if (file.name) {
          pathsToDelete.add(`${user.id}/${entry.name}/${file.name}`);
        }
      }
    } else if (entry.name) {
      pathsToDelete.add(`${user.id}/${entry.name}`);
    }
  }

  if (pathsToDelete.size > 0) {
    const { error: storageErr } = await admin.storage
      .from("documents")
      .remove(Array.from(pathsToDelete));

    if (storageErr) {
      return NextResponse.json(
        { error: `Failed to remove storage files: ${storageErr.message}` },
        { status: 500 }
      );
    }
  }

  // 2. Delete user-owned database rows explicitly before deleting auth user
  await admin.from("push_subscriptions").delete().eq("user_id", user.id);
  await admin.from("reminders").delete().eq("user_id", user.id);
  await admin.from("documents").delete().eq("user_id", user.id);
  await admin.from("deadlines").delete().eq("user_id", user.id);
  await admin.from("purchases").delete().eq("user_id", user.id);
  await admin.from("profiles").delete().eq("id", user.id);

  // 3. Delete Supabase Auth account last
  const { error: deleteUserErr } = await admin.auth.admin.deleteUser(user.id);
  if (deleteUserErr) {
    return NextResponse.json(
      { error: `Failed to delete account: ${deleteUserErr.message}` },
      { status: 500 }
    );
  }

  // 4. Clear current session cookies
  await supabase.auth.signOut();

  return NextResponse.json({ ok: true });
}

