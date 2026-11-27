"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import {
  deletePurchaseAction,
  markDeadlineDoneAction,
  markPurchaseKeptAction,
  markPurchaseReturnedAction,
} from "@/lib/purchase-actions";

export function PurchaseDetailActions({
  purchaseId,
  purchaseStatus,
  hasOpenReturnOrReplacement,
}: {
  purchaseId: string;
  purchaseStatus: "active" | "returned" | "archived";
  hasOpenReturnOrReplacement: boolean;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [confirmMode, setConfirmMode] = React.useState<
    "returned" | "kept" | "delete" | null
  >(null);
  const [loading, setLoading] = React.useState(false);

  const handleConfirm = async () => {
    if (!confirmMode) return;
    setLoading(true);

    if (confirmMode === "returned") {
      const res = await markPurchaseReturnedAction(purchaseId);
      setLoading(false);
      setConfirmMode(null);
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      showToast("Marked returned. Open deadlines dismissed.", "success");
      router.refresh();
      return;
    }

    if (confirmMode === "kept") {
      const res = await markPurchaseKeptAction(purchaseId);
      setLoading(false);
      setConfirmMode(null);
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      showToast("Marked kept. Return deadlines completed.", "success");
      router.refresh();
      return;
    }

    const res = await deletePurchaseAction(purchaseId);
    setLoading(false);
    setConfirmMode(null);
    if (!res.ok) {
      showToast(res.error, "error");
      return;
    }
    showToast("Purchase deleted.", "default");
    router.push("/purchases");
    router.refresh();
  };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {purchaseStatus === "active" && (
          <Button
            variant="secondary"
            onClick={() => setConfirmMode("returned")}
          >
            Mark returned
          </Button>
        )}
        {purchaseStatus === "active" && hasOpenReturnOrReplacement && (
          <Button variant="secondary" onClick={() => setConfirmMode("kept")}>
            Mark kept
          </Button>
        )}
        <Link href={`/purchases/${purchaseId}/edit`}>
          <Button variant="secondary">Edit</Button>
        </Link>
        <Button
          variant="destructive"
          onClick={() => setConfirmMode("delete")}
        >
          Delete
        </Button>
      </div>

      <ConfirmDialog
        open={confirmMode === "returned"}
        title="Mark purchase as returned?"
        description="This sets the purchase to returned and dismisses all open deadlines for it."
        confirmLabel="Mark returned"
        loading={loading}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmMode(null)}
      />

      <ConfirmDialog
        open={confirmMode === "kept"}
        title="Mark purchase as kept?"
        description="This marks open return and replacement deadlines as done while keeping your warranty deadlines active."
        confirmLabel="Mark kept"
        loading={loading}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmMode(null)}
      />

      <ConfirmDialog
        open={confirmMode === "delete"}
        title="Delete purchase?"
        description="This permanently removes the purchase and all of its deadlines."
        confirmLabel="Delete"
        destructive
        loading={loading}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmMode(null)}
      />
    </>
  );
}

export function MarkDeadlineDoneButton({
  deadlineId,
  purchaseId,
}: {
  deadlineId: string;
  purchaseId: string;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = React.useState(false);

  const handleClick = async () => {
    setLoading(true);
    const res = await markDeadlineDoneAction(deadlineId, purchaseId);
    setLoading(false);
    if (!res.ok) {
      showToast(res.error, "error");
      return;
    }
    showToast("Deadline marked done.", "success");
    router.refresh();
  };

  return (
    <Button variant="secondary" onClick={handleClick} disabled={loading}>
      {loading ? "Saving..." : "Mark done"}
    </Button>
  );
}

