import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";

export const metadata: Metadata = {
  title: "Add Purchase | ReturnRadar",
  description: "Log a new purchase, apply seller policy suggestions, and attach your invoice.",
};
import { createClient } from "@/lib/supabase/server";
import { listActivePolicyPresets } from "@/lib/policy-presets";
import { AppShell } from "@/components/layout/app-shell";
import { PurchaseForm } from "@/components/purchase/purchase-form";
import { Skeleton } from "@/components/ui/skeleton";

async function NewPurchaseContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, presets] = await Promise.all([
    supabase
      .from("profiles")
      .select("timezone")
      .eq("id", user.id)
      .single(),
    listActivePolicyPresets(supabase),
  ]);

  return (
    <PurchaseForm
      mode="create"
      presets={presets}
      timezone={profile?.timezone ?? "Asia/Kolkata"}
    />
  );
}

export default function NewPurchasePage() {
  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-1">
          <h1 className="text-heading text-[var(--text)]">Add purchase</h1>
          <p className="text-body text-[var(--text-muted)]">
            Log a purchase, apply seller rules, and attach your invoice.
          </p>
        </header>

        <Suspense
          fallback={
            <div className="flex flex-col gap-4">
              <Skeleton className="h-64 w-full" label="Loading form" />
              <Skeleton className="h-32 w-full" label="Loading deadlines" />
            </div>
          }
        >
          <NewPurchaseContent />
        </Suspense>
      </div>
    </AppShell>
  );
}

