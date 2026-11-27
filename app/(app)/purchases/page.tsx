import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

export const metadata: Metadata = {
  title: "Purchases | ReturnRadar",
  description: "Search, filter, and sort all your tracked purchases and deadlines.",
};
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { DashboardPurchaseItem } from "@/lib/dashboard";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { PurchasesList } from "@/components/purchase/purchases-list";

async function PurchasesListLoader() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: purchases, error: purchasesErr }, { data: profile }] =
    await Promise.all([
      supabase
        .from("purchases")
        .select(
          "id, product_name, seller, price_paise, image_url, purchase_date, status, created_at, deadlines(id, type, label, due_date, status)"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("profiles")
        .select("timezone")
        .eq("id", user.id)
        .single(),
    ]);

  if (purchasesErr) {
    return (
      <ErrorState
        title="Could not load purchases"
        description={purchasesErr.message}
      />
    );
  }

  return (
    <PurchasesList
      purchases={(purchases ?? []) as DashboardPurchaseItem[]}
      timezone={profile?.timezone ?? "Asia/Kolkata"}
    />
  );
}

export default function PurchasesPage() {
  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-heading text-[var(--text)]">Purchases</h1>
          <Link href="/purchases/new">
            <Button variant="primary">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add purchase
            </Button>
          </Link>
        </div>

        <Suspense
          fallback={
            <div className="flex flex-col gap-3">
              <Skeleton className="h-11 w-full" label="Loading search" />
              <Skeleton className="h-24 w-full" label="Loading purchases" />
              <Skeleton className="h-24 w-full" label="Loading purchases" />
            </div>
          }
        >
          <PurchasesListLoader />
        </Suspense>
      </div>
    </AppShell>
  );
}
