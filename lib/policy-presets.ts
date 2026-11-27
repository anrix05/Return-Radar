import type { SupabaseClient } from "@supabase/supabase-js";
import type { ConfidenceLevel } from "@/lib/deadlines";

export interface PolicyPresetRecord {
  id: string;
  seller: string;
  category: string | null;
  return_days: number | null;
  replacement_days: number | null;
  exchange_days: number | null;
  default_warranty_months: number | null;
  policy_type: "return" | "replacement" | "exchange" | "mixed" | "unknown" | null;
  confidence_level: ConfidenceLevel;
  is_verified: boolean;
  source_url: string | null;
  note: string | null;
  verified_at: string | null;
  is_active: boolean;
}

/**
 * Retrieves an exact seller + category match from active policy_presets.
 * Never guesses another seller or invents a category match; returns null if none exists.
 */
export async function getPolicyPreset(
  supabase: SupabaseClient,
  seller: string,
  category: string
): Promise<PolicyPresetRecord | null> {
  const cleanSeller = seller.trim();
  const cleanCategory = category.trim();
  if (!cleanSeller || !cleanCategory || cleanSeller.toLowerCase() === "other") {
    return null;
  }

  const { data, error } = await supabase
    .from("policy_presets")
    .select(
      "id, seller, category, return_days, replacement_days, exchange_days, default_warranty_months, policy_type, confidence_level, is_verified, source_url, note, verified_at, is_active"
    )
    .ilike("seller", cleanSeller)
    .ilike("category", cleanCategory)
    .eq("is_active", true)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch policy preset: ${error.message}`);
  }

  return data as PolicyPresetRecord | null;
}

/**
 * Lists all active policy presets for selection/preview.
 */
export async function listActivePolicyPresets(
  supabase: SupabaseClient
): Promise<PolicyPresetRecord[]> {
  const { data, error } = await supabase
    .from("policy_presets")
    .select(
      "id, seller, category, return_days, replacement_days, exchange_days, default_warranty_months, policy_type, confidence_level, is_verified, source_url, note, verified_at, is_active"
    )
    .eq("is_active", true)
    .order("seller", { ascending: true })
    .order("category", { ascending: true });

  if (error) {
    throw new Error(`Failed to list policy presets: ${error.message}`);
  }

  return (data ?? []) as PolicyPresetRecord[];
}

