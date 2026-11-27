import { z } from "zod";

const offsetArraySchema = z
  .array(z.number().int().min(0).max(365))
  .max(5, "Maximum 5 reminder offsets allowed.");

export function isValidIanaTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export const settingsSchema = z.object({
  timezone: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .refine(isValidIanaTimezone, "Select a valid IANA timezone."),
  email_reminders: z.boolean(),
  push_reminders: z.boolean(),
  return_offsets: offsetArraySchema,
  warranty_offsets: offsetArraySchema,
});

export const pushSubscriptionSchema = z.object({
  endpoint: z.string().url("Invalid push endpoint URL."),
  p256dh: z.string().min(1, "Missing p256dh key."),
  auth: z.string().min(1, "Missing auth secret."),
});

export type SettingsInput = z.infer<typeof settingsSchema>;
export type PushSubscriptionInput = z.infer<typeof pushSubscriptionSchema>;

export function parseOffsetsCsv(raw: string): number[] {
  const parts = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (parts.length > 5) {
    throw new Error("Enter at most 5 reminder days.");
  }

  const nums = parts.map((p) => {
    if (!/^\d+$/.test(p)) {
      throw new Error("Offsets must be whole numbers between 0 and 365.");
    }
    const n = Number(p);
    if (n < 0 || n > 365) {
      throw new Error("Each offset must be between 0 and 365 days.");
    }
    return n;
  });

  return Array.from(new Set(nums)).sort((a, b) => b - a);
}

