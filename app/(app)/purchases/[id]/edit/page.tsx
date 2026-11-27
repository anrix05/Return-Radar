import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";

export const metadata: Metadata = {
  title: "Edit Purchase | ReturnRadar",
  description: "Update purchase details and return or warranty deadlines.",
};
import { createClient } from "@/lib/supabase/server";
import { listActivePolicyPresets } from "@/lib/policy-presets";
import { AppShell } from "@/components/layout/app-shell";
import { PurchaseForm } from "@/components/purchase/purchase-form";
import { Skeleton } from "@/components/ui/skeleton";

async function EditPurchaseContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: purchase }, { data: deadlines }, { data: profile }, presets] =
    await Promise.all([
      supabase
        .from("purchases")
        .select("*")
        .eq("id", id)
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("deadlines")
        .select("*")
        .eq("purchase_id", id)
        .eq("user_id", user.id)
        .order("due_date", { ascending: true }),
      supabase
        .from("profiles")
        .select("timezone")
        .eq("id", user.id)
        .single(),
      listActivePolicyPresets(supabase),
    ]);

  if (!purchase) {
    notFound();
  }

  return (
    <PurchaseForm
      mode="edit"
      presets={presets}
      timezone={profile?.timezone ?? "Asia/Kolkata"}
      initialData={{
        id: purchase.id,
        product_name: purchase.product_name,
        seller: purchase.seller,
        category: purchase.category,
        price_paise: purchase.price_paise,
        image_url: purchase.image_url,
        purchase_date: purchase.purchase_date,
        delivery_date: purchase.delivery_date,
        notes: purchase.notes,
        deadlines: (deadlines ?? []).map((d) => ({
          id: d.id,
          type: d.type,
          label: d.label,
          start_date: d.start_date,
          due_date: d.due_date,
          status: d.status,
          from_preset: d.from_preset,
          date_basis: d.date_basis ?? "purchase_date",
          source_url: d.source_url,
          confidence_level: d.confidence_level,
          is_manual: d.is_manual ?? false,
        })),
      }}
    />
  );
}

export default function EditPurchasePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-1">
          <span className="text-overline text-[var(--text-muted)]">
            Edit purchase
          </span>
          <h1 className="text-heading text-[var(--text)]">Edit purchase</h1>
        </header>

        <Suspense
          fallback={
            <div className="flex flex-col gap-4">
              <Skeleton className="h-64 w-full" label="Loading purchase" />
            </div>
          }
        >
          <EditPurchaseContent params={params} />
        </Suspense>
      </div>
    </AppShell>
  );
}

