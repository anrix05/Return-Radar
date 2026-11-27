import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPolicyPreset, listActivePolicyPresets } from "@/lib/policy-presets";
import { policyPresetAdminSchema } from "@/lib/validators/purchase";

function isAdminEmail(email: string | undefined): boolean {
  if (!email) return false;
  const allowList = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowList.includes(email.toLowerCase());
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const seller = searchParams.get("seller");
  const category = searchParams.get("category");

  try {
    if (seller && category) {
      const preset = await getPolicyPreset(supabase, seller, category);
      return NextResponse.json({ preset });
    }
    const presets = await listActivePolicyPresets(supabase);
    return NextResponse.json({ presets });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load presets" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isAdminEmail(user.email)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = policyPresetAdminSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid preset payload" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const payload = {
    seller: parsed.data.seller,
    category: parsed.data.category,
    return_days: parsed.data.return_days,
    replacement_days: parsed.data.replacement_days,
    exchange_days: parsed.data.exchange_days ?? null,
    default_warranty_months: parsed.data.default_warranty_months,
    policy_type: parsed.data.policy_type ?? null,
    confidence_level: parsed.data.confidence_level,
    is_verified: parsed.data.is_verified,
    source_url: parsed.data.source_url ?? null,
    note: parsed.data.note ?? null,
    verified_at: parsed.data.verified_at ?? null,
    is_active: parsed.data.is_active ?? true,
    updated_at: new Date().toISOString(),
  };

  if (parsed.data.id) {
    const { data, error } = await admin
      .from("policy_presets")
      .update(payload)
      .eq("id", parsed.data.id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ preset: data });
  }

  const { data, error } = await admin
    .from("policy_presets")
    .insert(payload)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ preset: data }, { status: 201 });
}

