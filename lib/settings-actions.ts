"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { syncRemindersForPurchase } from "@/lib/reminders";
import { settingsSchema, type SettingsInput } from "@/lib/validators/settings";
import type { ActionResult } from "@/lib/purchase-actions";

export async function updateSettingsAction(
  input: SettingsInput
): Promise<ActionResult> {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid settings.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Not authenticated." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      timezone: parsed.data.timezone,
      email_reminders: parsed.data.email_reminders,
      push_reminders: parsed.data.push_reminders,
      return_offsets: parsed.data.return_offsets,
      warranty_offsets: parsed.data.warranty_offsets,
    })
    .eq("id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  // Re-sync pending reminders for all active purchases
  const { data: activePurchases } = await supabase
    .from("purchases")
    .select("id")
    .eq("user_id", user.id)
    .eq("status", "active");

  for (const p of activePurchases ?? []) {
    await syncRemindersForPurchase(supabase, user.id, p.id);
  }

  revalidatePath("/settings");
  revalidatePath("/home");
  return { ok: true, data: undefined };
}

