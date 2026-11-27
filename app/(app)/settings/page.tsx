import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";

export const metadata: Metadata = {
  title: "Settings | ReturnRadar",
  description: "Manage your timezone, email and web push reminders, and account.",
};
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { SettingsForm } from "@/components/settings/settings-form";

async function SettingsContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, { count: subCount }] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "timezone, email_reminders, push_reminders, return_offsets, warranty_offsets"
      )
      .eq("id", user.id)
      .single(),
    supabase
      .from("push_subscriptions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
  ]);

  return (
    <SettingsForm
      initialTimezone={profile?.timezone ?? "Asia/Kolkata"}
      initialEmailReminders={profile?.email_reminders ?? true}
      initialPushReminders={profile?.push_reminders ?? true}
      initialReturnOffsets={profile?.return_offsets ?? [3, 1, 0]}
      initialWarrantyOffsets={profile?.warranty_offsets ?? [30, 7]}
      subscriptionCount={subCount ?? 0}
    />
  );
}

export default function SettingsPage() {
  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-1">
          <h1 className="text-heading text-[var(--text)]">Settings</h1>
          <p className="text-body text-[var(--text-muted)]">
            Choose when and how ReturnRadar reminds you.
          </p>
        </header>

        <Suspense
          fallback={
            <div className="flex flex-col gap-4">
              <Skeleton className="h-64 w-full" label="Loading settings" />
              <Skeleton className="h-32 w-full" label="Loading push status" />
            </div>
          }
        >
          <SettingsContent />
        </Suspense>
      </div>
    </AppShell>
  );
}

