"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Bell, BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { StatusChip } from "@/components/ui/status-chip";
import { useToast } from "@/components/ui/toast";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { updateSettingsAction } from "@/lib/settings-actions";
import { parseOffsetsCsv } from "@/lib/validators/settings";

const TIMEZONE_OPTIONS = [
  { value: "Asia/Kolkata", label: "Asia/Kolkata (IST, UTC+5:30)" },
  { value: "UTC", label: "UTC" },
  { value: "Europe/London", label: "Europe/London" },
  { value: "America/New_York", label: "America/New_York" },
  { value: "America/Los_Angeles", label: "America/Los_Angeles" },
  { value: "Asia/Singapore", label: "Asia/Singapore" },
  { value: "Asia/Dubai", label: "Asia/Dubai" },
];

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export interface SettingsFormProps {
  initialTimezone: string;
  initialEmailReminders: boolean;
  initialPushReminders: boolean;
  initialReturnOffsets: number[];
  initialWarrantyOffsets: number[];
  subscriptionCount: number;
}

export function SettingsForm({
  initialTimezone,
  initialEmailReminders,
  initialPushReminders,
  initialReturnOffsets,
  initialWarrantyOffsets,
  subscriptionCount,
}: SettingsFormProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [timezone, setTimezone] = React.useState(initialTimezone);
  const [emailReminders, setEmailReminders] = React.useState(
    initialEmailReminders
  );
  const [pushReminders, setPushReminders] = React.useState(
    initialPushReminders
  );
  const [returnOffsetsStr, setReturnOffsetsStr] = React.useState(
    initialReturnOffsets.join(", ")
  );
  const [warrantyOffsetsStr, setWarrantyOffsetsStr] = React.useState(
    initialWarrantyOffsets.join(", ")
  );
  const [saving, setSaving] = React.useState(false);

  const [pushBusy, setPushBusy] = React.useState(false);
  const [subCount, setSubCount] = React.useState(subscriptionCount);
  const browserPermission = React.useSyncExternalStore(
    () => () => {},
    () => (typeof Notification !== "undefined" ? Notification.permission : "default"),
    () => "default"
  );
  const [permissionOverride, setPermissionOverride] = React.useState<string | null>(null);
  const permission = permissionOverride ?? browserPermission;

  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [deletePassword, setDeletePassword] = React.useState("");
  const [deleteConfirmText, setDeleteConfirmText] = React.useState("");
  const [deletingAccount, setDeletingAccount] = React.useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    let returnOffsets: number[];
    let warrantyOffsets: number[];
    try {
      returnOffsets = parseOffsetsCsv(returnOffsetsStr);
      warrantyOffsets = parseOffsetsCsv(warrantyOffsetsStr);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Invalid reminder offsets.",
        "error"
      );
      return;
    }

    setSaving(true);
    const res = await updateSettingsAction({
      timezone,
      email_reminders: emailReminders,
      push_reminders: pushReminders,
      return_offsets: returnOffsets,
      warranty_offsets: warrantyOffsets,
    });
    setSaving(false);

    if (!res.ok) {
      showToast(res.error, "error");
      return;
    }
    showToast("Settings saved.", "success");
    router.refresh();
  };

  const handleEnablePush = async () => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    ) {
      showToast("Web Push is not supported in this browser.", "error");
      return;
    }

    setPushBusy(true);
    try {
      const perm = await Notification.requestPermission();
      setPermissionOverride(perm);
      if (perm !== "granted") {
        showToast("Notification permission was not granted.", "error");
        return;
      }

      const vapidRes = await fetch("/api/push/subscribe");
      const { publicKey } = await vapidRes.json();
      if (!publicKey) {
        showToast("VAPID public key is not configured on the server.", "error");
        return;
      }

      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const appServerKey = urlBase64ToUint8Array(publicKey);
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: appServerKey.buffer as ArrayBuffer,
      });

      const subJson = sub.toJSON();
      const saveRes = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: sub.endpoint,
          p256dh: subJson.keys?.p256dh ?? "",
          auth: subJson.keys?.auth ?? "",
        }),
      });

      if (!saveRes.ok) {
        const err = await saveRes.json().catch(() => ({}));
        showToast(err.error ?? "Failed to save push subscription.", "error");
        return;
      }

      setSubCount((c) => Math.max(1, c + 1));
      showToast("Push notifications enabled on this device.", "success");
      router.refresh();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not enable push.",
        "error"
      );
    } finally {
      setPushBusy(false);
    }
  };

  const handleDisablePush = async () => {
    setPushBusy(true);
    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.getRegistration("/sw.js");
        const sub = await reg?.pushManager.getSubscription();
        if (sub) {
          await sub.unsubscribe();
          await fetch("/api/push/subscribe", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: sub.endpoint }),
          });
        } else {
          await fetch("/api/push/subscribe", { method: "DELETE" });
        }
      }
      setSubCount(0);
      showToast("Push subscription removed.", "default");
      router.refresh();
    } catch {
      showToast("Failed to remove push subscription.", "error");
    } finally {
      setPushBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <form
        onSubmit={handleSave}
        className="flex flex-col gap-5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6"
      >
        <h2 className="text-title text-[var(--text)]">
          Reminders &amp; Timezone
        </h2>

        <Select
          label="Timezone"
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          options={TIMEZONE_OPTIONS}
        />

        <div className="flex flex-col gap-3">
          <div className="flex min-h-[52px] items-center justify-between gap-3 rounded-[10px] border border-[var(--border)] px-4 py-2">
            <div>
              <p className="text-body font-medium text-[var(--text)]">
                Email alerts
              </p>
              <p className="text-caption text-[var(--text-muted)]">
                Get an email at 9:00 AM before a deadline
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={emailReminders}
              aria-label="Toggle email alerts"
              onClick={() => setEmailReminders((v) => !v)}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] ${
                emailReminders
                  ? "border-[var(--primary)] bg-[var(--primary)]"
                  : "border-[var(--border)] bg-[var(--bg)]"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full transition-transform ${
                  emailReminders
                    ? "translate-x-6 bg-[var(--on-primary)]"
                    : "translate-x-1 bg-[var(--text-muted)]"
                }`}
              />
            </button>
          </div>

          <div className="flex min-h-[52px] items-center justify-between gap-3 rounded-[10px] border border-[var(--border)] px-4 py-2">
            <div>
              <p className="text-body font-medium text-[var(--text)]">
                Browser notifications
              </p>
              <p className="text-caption text-[var(--text-muted)]">
                Get a notification on this device at 9:00 AM
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={pushReminders}
              aria-label="Toggle browser notifications"
              onClick={() => setPushReminders((v) => !v)}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] ${
                pushReminders
                  ? "border-[var(--primary)] bg-[var(--primary)]"
                  : "border-[var(--border)] bg-[var(--bg)]"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full transition-transform ${
                  pushReminders
                    ? "translate-x-6 bg-[var(--on-primary)]"
                    : "translate-x-1 bg-[var(--text-muted)]"
                }`}
              />
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Remind me before returns end (days)"
            value={returnOffsetsStr}
            onChange={(e) => setReturnOffsetsStr(e.target.value)}
            hint="e.g. 3, 1, 0 (0 = on the last day)"
          />
          <Input
            label="Remind me before warranty ends (days)"
            value={warrantyOffsetsStr}
            onChange={(e) => setWarrantyOffsetsStr(e.target.value)}
            hint="e.g. 30, 7 (up to 5 numbers)"
          />
        </div>

        <div className="flex justify-end">
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "Saving..." : "Save settings"}
          </Button>
        </div>
      </form>

      {/* Web Push device registration */}
      <section
        aria-labelledby="push-heading"
        className="flex flex-col gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="push-heading" className="text-title text-[var(--text)]">
              Notifications on this device
            </h2>
            <p className="text-caption text-[var(--text-muted)]">
              Browser permission: {permission} · Active devices: {subCount}
            </p>
          </div>
          {subCount > 0 && <StatusChip status="safe" />}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={handleEnablePush}
            disabled={pushBusy}
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {pushBusy ? "Working..." : "Turn on notifications here"}
          </Button>
          {subCount > 0 && (
            <Button
              variant="ghost"
              onClick={handleDisablePush}
              disabled={pushBusy}
            >
              <BellOff className="h-4 w-4" aria-hidden="true" />
              Turn off here
            </Button>
          )}
        </div>
      </section>

      {/* Account */}
      <section
        aria-labelledby="account-heading"
        className="flex flex-col gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="account-heading" className="text-title text-[var(--text)]">
              Account
            </h2>
            <p className="text-caption text-[var(--text-muted)]">
              Sign out of ReturnRadar on this device.
            </p>
          </div>
          <SignOutButton />
        </div>

        <div className="border-t border-[var(--border)] pt-4">
          <div className="flex flex-col gap-3">
            <div>
              <h3 className="text-body font-semibold text-[var(--text)]">
                Delete account
              </h3>
              <p className="text-caption text-[var(--text-muted)]">
                Permanently deletes your account, all purchases, deadlines,
                reminders, push subscriptions, and uploaded invoices.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Password (required unless signed in recently)"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
              />
              <Input
                label='Type "DELETE" to confirm'
                placeholder="DELETE"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
              />
            </div>
            <div>
              <Button
                variant="destructive"
                disabled={deleteConfirmText !== "DELETE" || deletingAccount}
                onClick={() => setDeleteDialogOpen(true)}
              >
                Delete account permanently
              </Button>
            </div>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Permanently delete your account?"
        description="This action cannot be undone. All purchases, deadlines, reminders, and uploaded documents will be permanently erased."
        confirmLabel="Delete my account"
        destructive
        loading={deletingAccount}
        onCancel={() => setDeleteDialogOpen(false)}
        onConfirm={async () => {
          setDeletingAccount(true);
          try {
            const res = await fetch("/api/account/delete", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                confirm: deleteConfirmText,
                password: deletePassword || undefined,
              }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
              showToast(data.error ?? "Could not delete account.", "error");
              setDeletingAccount(false);
              setDeleteDialogOpen(false);
              return;
            }
            showToast("Account deleted.", "default");
            router.push("/login");
            router.refresh();
          } catch {
            showToast("Network error while deleting account.", "error");
            setDeletingAccount(false);
            setDeleteDialogOpen(false);
          }
        }}
      />
    </div>
  );
}
