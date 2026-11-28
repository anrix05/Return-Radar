"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { parseInrToPaise } from "@/lib/money";
import { lookupProductImage } from "@/lib/product-image";
import {
  cancelRemindersForDeadlines,
  syncRemindersForPurchase,
} from "@/lib/reminders";
import {
  purchasePayloadSchema,
  type PurchasePayloadInput,
} from "@/lib/validators/purchase";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const uuidSchema = z.string().uuid("Invalid identifier.");

/**
 * Creates a purchase and its deadlines in a single database transaction.
 */
export async function createPurchaseAction(
  input: PurchasePayloadInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = purchasePayloadSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid purchase data.",
    };
  }

  let pricePaise: number | null = null;
  try {
    pricePaise = parseInrToPaise(parsed.data.price_inr);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Invalid price.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: "Not authenticated." };
  }

  const { data, error } = await supabase.rpc("create_purchase_with_deadlines", {
    p_product_name: parsed.data.product_name,
    p_seller: parsed.data.seller || null,
    p_category: parsed.data.category || null,
    p_price_paise: pricePaise,
    p_purchase_date: parsed.data.purchase_date,
    p_delivery_date: parsed.data.delivery_date || null,
    p_notes: parsed.data.notes || null,
    p_deadlines: parsed.data.deadlines,
  });

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "Could not save purchase.",
    };
  }

  const purchaseId = String(data);

  await Promise.all([
    (async () => {
      const resolvedImageUrl =
        parsed.data.image_url ??
        (await lookupProductImage(parsed.data.product_name));
      if (resolvedImageUrl) {
        await supabase
          .from("purchases")
          .update({ image_url: resolvedImageUrl })
          .eq("id", purchaseId)
          .eq("user_id", user.id);
      }
    })(),
    syncRemindersForPurchase(supabase, user.id, purchaseId),
  ]);

  revalidatePath("/home");
  revalidatePath("/purchases");
  return { ok: true, data: { id: purchaseId } };
}

/**
 * Updates a purchase and its deadlines in a single database transaction.
 */
export async function updatePurchaseAction(
  purchaseId: string,
  input: PurchasePayloadInput
): Promise<ActionResult<{ id: string }>> {
  const idCheck = uuidSchema.safeParse(purchaseId);
  if (!idCheck.success) {
    return { ok: false, error: "Invalid purchase ID." };
  }

  const parsed = purchasePayloadSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid purchase data.",
    };
  }

  let pricePaise: number | null = null;
  try {
    pricePaise = parseInrToPaise(parsed.data.price_inr);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Invalid price.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: "Not authenticated." };
  }

  const { data, error } = await supabase.rpc("update_purchase_with_deadlines", {
    p_purchase_id: idCheck.data,
    p_product_name: parsed.data.product_name,
    p_seller: parsed.data.seller || null,
    p_category: parsed.data.category || null,
    p_price_paise: pricePaise,
    p_purchase_date: parsed.data.purchase_date,
    p_delivery_date: parsed.data.delivery_date || null,
    p_notes: parsed.data.notes || null,
    p_deadlines: parsed.data.deadlines,
  });

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "Could not update purchase.",
    };
  }

  await Promise.all([
    parsed.data.image_url !== undefined
      ? supabase
          .from("purchases")
          .update({ image_url: parsed.data.image_url })
          .eq("id", idCheck.data)
          .eq("user_id", user.id)
      : Promise.resolve(),
    syncRemindersForPurchase(supabase, user.id, idCheck.data),
  ]);

  revalidatePath("/home");
  revalidatePath("/purchases");
  revalidatePath(`/purchases/${idCheck.data}`);
  return { ok: true, data: { id: String(data) } };
}

/**
 * Deletes a purchase (cascades to deadlines and documents via DB FK).
 */
export async function deletePurchaseAction(
  purchaseId: string
): Promise<ActionResult> {
  const idCheck = uuidSchema.safeParse(purchaseId);
  if (!idCheck.success) {
    return { ok: false, error: "Invalid purchase ID." };
  }

  const supabase = await createClient();
  const { data: docs } = await supabase
    .from("documents")
    .select("storage_path")
    .eq("purchase_id", idCheck.data);

  const paths = (docs ?? []).map((d) => d.storage_path).filter(Boolean);
  if (paths.length > 0) {
    await supabase.storage.from("documents").remove(paths);
  }

  const { error } = await supabase
    .from("purchases")
    .delete()
    .eq("id", idCheck.data);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/home");
  revalidatePath("/purchases");
  return { ok: true, data: undefined };
}

/**
 * Marks a purchase as 'returned' and dismisses ALL open deadlines for it.
 * Phase 5 will hook reminder cancellation here.
 */
export async function markPurchaseReturnedAction(
  purchaseId: string
): Promise<ActionResult> {
  const idCheck = uuidSchema.safeParse(purchaseId);
  if (!idCheck.success) {
    return { ok: false, error: "Invalid purchase ID." };
  }

  const supabase = await createClient();
  const { error: purchaseErr } = await supabase
    .from("purchases")
    .update({ status: "returned" })
    .eq("id", idCheck.data);

  if (purchaseErr) {
    return { ok: false, error: purchaseErr.message };
  }

  const { error: deadlineErr } = await supabase
    .from("deadlines")
    .update({ status: "dismissed" })
    .eq("purchase_id", idCheck.data)
    .eq("status", "open");

  if (deadlineErr) {
    return { ok: false, error: deadlineErr.message };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    await syncRemindersForPurchase(supabase, user.id, idCheck.data);
  }

  revalidatePath("/home");
  revalidatePath("/purchases");
  revalidatePath(`/purchases/${idCheck.data}`);
  return { ok: true, data: undefined };
}

/**
 * Marks open return/replacement deadlines as 'done' while leaving warranty deadlines open.
 * Phase 5 will hook return-reminder cancellation here.
 */
export async function markPurchaseKeptAction(
  purchaseId: string
): Promise<ActionResult> {
  const idCheck = uuidSchema.safeParse(purchaseId);
  if (!idCheck.success) {
    return { ok: false, error: "Invalid purchase ID." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("deadlines")
    .update({ status: "done" })
    .eq("purchase_id", idCheck.data)
    .eq("status", "open")
    .in("type", ["return", "replacement"]);

  if (error) {
    return { ok: false, error: error.message };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    await syncRemindersForPurchase(supabase, user.id, idCheck.data);
  }

  revalidatePath("/home");
  revalidatePath("/purchases");
  revalidatePath(`/purchases/${idCheck.data}`);
  return { ok: true, data: undefined };
}

/**
 * Marks a single deadline as 'done'.
 * Phase 5 will hook reminder cancellation here.
 */
export async function markDeadlineDoneAction(
  deadlineId: string,
  purchaseId: string
): Promise<ActionResult> {
  const dCheck = uuidSchema.safeParse(deadlineId);
  const pCheck = uuidSchema.safeParse(purchaseId);
  if (!dCheck.success || !pCheck.success) {
    return { ok: false, error: "Invalid ID." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("deadlines")
    .update({ status: "done" })
    .eq("id", dCheck.data)
    .eq("purchase_id", pCheck.data);

  if (error) {
    return { ok: false, error: error.message };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    await cancelRemindersForDeadlines(supabase, user.id, [dCheck.data]);
  }

  revalidatePath("/home");
  revalidatePath("/purchases");
  revalidatePath(`/purchases/${pCheck.data}`);
  return { ok: true, data: undefined };
}

