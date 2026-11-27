import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

interface ClaimedReminder {
  id: string;
  deadline_id: string;
  user_id: string;
  remind_at: string;
  channel: "email" | "push";
  attempts: number;
  max_attempts: number;
}

const DEADLINE_LABELS: Record<string, string> = {
  return: "Return window",
  replacement: "Replacement window",
  warranty: "Manufacturer warranty",
  extended_warranty: "Extended warranty",
  custom: "Custom deadline",
};

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildEmailHtml(params: {
  productName: string;
  deadlineLabel: string;
  dueDate: string;
  purchaseUrl: string;
}) {
  const product = escapeHtml(params.productName);
  const label = escapeHtml(params.deadlineLabel);
  const due = escapeHtml(params.dueDate);
  const url = escapeHtml(params.purchaseUrl);

  return `
  <div style="background:#FAF7F2;padding:32px 16px;font-family:Inter,Arial,sans-serif;color:#24211F;">
    <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border:1px solid #E8E2DA;border-radius:12px;padding:24px;">
      <p style="margin:0 0 8px;font-size:12px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:#6B635C;">
        ReturnRadar Reminder
      </p>
      <h1 style="margin:0 0 12px;font-size:22px;line-height:30px;font-weight:700;color:#24211F;">
        ${product}
      </h1>
      <p style="margin:0 0 20px;font-size:16px;line-height:24px;color:#24211F;">
        Your <strong>${label}</strong> is due on <strong>${due}</strong>.
      </p>
      <a href="${url}" style="display:inline-block;background:#24211F;color:#FAF7F2;text-decoration:none;font-weight:600;font-size:16px;padding:12px 20px;border-radius:10px;">
        View purchase
      </a>
    </div>
  </div>`;
}

Deno.serve(async (req) => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const resendApiKey = Deno.env.get("RESEND_API_KEY");
  const vapidPublicKey = Deno.env.get("VAPID_PUBLIC_KEY");
  const vapidPrivateKey = Deno.env.get("VAPID_PRIVATE_KEY");
  const vapidSubject =
    Deno.env.get("VAPID_SUBJECT") ?? "mailto:alerts@returnradar.app";
  const appUrl = (Deno.env.get("APP_URL") ?? "http://localhost:3000").replace(
    /\/$/,
    ""
  );

  // Require service role bearer token for invocations
  const authHeader = req.headers.get("Authorization") ?? "";
  if (!serviceRoleKey || authHeader !== `Bearer ${serviceRoleKey}`) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!supabaseUrl) {
    return new Response(JSON.stringify({ error: "Missing SUPABASE_URL" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (vapidPublicKey && vapidPrivateKey) {
    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: claimed, error: claimErr } = await admin.rpc(
    "claim_due_reminders",
    { p_batch_size: 50 }
  );

  if (claimErr) {
    return new Response(JSON.stringify({ error: claimErr.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const reminders = (claimed ?? []) as ClaimedReminder[];
  let sentCount = 0;
  let failedCount = 0;
  let cancelledCount = 0;

  for (const rem of reminders) {
    try {
      const [{ data: deadline }, { data: profile }] = await Promise.all([
        admin
          .from("deadlines")
          .select(
            "id, type, label, due_date, status, purchase_id, purchases(id, product_name, status)"
          )
          .eq("id", rem.deadline_id)
          .maybeSingle(),
        admin
          .from("profiles")
          .select("email_reminders, push_reminders")
          .eq("id", rem.user_id)
          .maybeSingle(),
      ]);

      const purchase = Array.isArray(deadline?.purchases)
        ? deadline?.purchases[0]
        : deadline?.purchases;

      if (
        !deadline ||
        deadline.status !== "open" ||
        !purchase ||
        purchase.status !== "active"
      ) {
        await admin
          .from("reminders")
          .update({ status: "cancelled" })
          .eq("id", rem.id);
        cancelledCount += 1;
        continue;
      }

      const deadlineLabel =
        deadline.label || DEADLINE_LABELS[deadline.type] || deadline.type;
      const purchaseUrl = `${appUrl}/purchases/${purchase.id}`;

      if (rem.channel === "email") {
        if (!profile?.email_reminders) {
          await admin
            .from("reminders")
            .update({ status: "cancelled" })
            .eq("id", rem.id);
          cancelledCount += 1;
          continue;
        }

        if (!resendApiKey) {
          throw new Error("RESEND_API_KEY is not configured");
        }

        const { data: authUser, error: userErr } =
          await admin.auth.admin.getUserById(rem.user_id);
        if (userErr || !authUser?.user?.email) {
          throw new Error("User email not found");
        }

        const emailRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: "ReturnRadar <onboarding@resend.dev>",
            to: [authUser.user.email],
            subject: `Reminder: ${purchase.product_name} (${deadlineLabel} on ${deadline.due_date})`,
            html: buildEmailHtml({
              productName: purchase.product_name,
              deadlineLabel,
              dueDate: deadline.due_date,
              purchaseUrl,
            }),
          }),
        });

        if (!emailRes.ok) {
          const errText = await emailRes.text();
          throw new Error(`Resend HTTP ${emailRes.status}: ${errText}`);
        }
      } else {
        if (!profile?.push_reminders) {
          await admin
            .from("reminders")
            .update({ status: "cancelled" })
            .eq("id", rem.id);
          cancelledCount += 1;
          continue;
        }

        if (!vapidPublicKey || !vapidPrivateKey) {
          throw new Error("VAPID keys are not configured");
        }

        const { data: subs } = await admin
          .from("push_subscriptions")
          .select("id, endpoint, p256dh, auth")
          .eq("user_id", rem.user_id);

        if (!subs || subs.length === 0) {
          throw new Error("No push subscriptions registered for user");
        }

        let deliveredToAny = false;
        let lastPushError = "";
        const payload = JSON.stringify({
          title: `${purchase.product_name} — ${deadlineLabel}`,
          body: `Due on ${deadline.due_date}. Tap to view details.`,
          url: `/purchases/${purchase.id}`,
        });

        for (const sub of subs) {
          try {
            await webpush.sendNotification(
              {
                endpoint: sub.endpoint,
                keys: { p256dh: sub.p256dh, auth: sub.auth },
              },
              payload
            );
            deliveredToAny = true;
          } catch (pushErr: unknown) {
            const statusCode =
              typeof pushErr === "object" &&
              pushErr !== null &&
              "statusCode" in pushErr
                ? Number((pushErr as { statusCode: number }).statusCode)
                : 0;
            if (statusCode === 404 || statusCode === 410) {
              await admin
                .from("push_subscriptions")
                .delete()
                .eq("id", sub.id);
            } else {
              lastPushError =
                pushErr instanceof Error ? pushErr.message : String(pushErr);
            }
          }
        }

        if (!deliveredToAny) {
          throw new Error(
            lastPushError || "All push subscriptions expired or failed"
          );
        }
      }

      await admin
        .from("reminders")
        .update({
          status: "sent",
          sent_at: new Date().toISOString(),
          error: null,
        })
        .eq("id", rem.id);
      sentCount += 1;
    } catch (err) {
      await admin
        .from("reminders")
        .update({
          status: "failed",
          error: err instanceof Error ? err.message : String(err),
        })
        .eq("id", rem.id);
      failedCount += 1;
    }
  }

  return new Response(
    JSON.stringify({
      claimed: reminders.length,
      sent: sentCount,
      failed: failedCount,
      cancelled: cancelledCount,
    }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );
});

