import { z } from "zod";

const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format.");

export const deadlineInputSchema = z.object({
  id: z.string().uuid().optional(),
  type: z.enum([
    "return",
    "replacement",
    "warranty",
    "extended_warranty",
    "custom",
  ]),
  label: z.string().trim().max(80).nullable().optional(),
  start_date: isoDateSchema,
  due_date: isoDateSchema,
  status: z.enum(["open", "done", "expired", "dismissed"]).optional(),
  from_preset: z.boolean().default(false),
  date_basis: z
    .enum(["purchase_date", "delivery_date", "custom"])
    .default("purchase_date"),
  source_url: z.string().url().nullable().optional(),
  confidence_level: z
    .enum(["verified", "provisional", "unverified"])
    .nullable()
    .optional(),
  is_manual: z.boolean().default(false),
});

export const purchasePayloadSchema = z.object({
  product_name: z
    .string()
    .trim()
    .min(1, "Enter a product name.")
    .max(120, "Product name must be 120 characters or fewer."),
  seller: z.string().trim().max(80).nullable().optional(),
  category: z.string().trim().max(60).nullable().optional(),
  price_inr: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^\d+(\.\d{1,2})?$/.test(val.replace(/,/g, "")),
      "Enter a valid INR amount (e.g. 1499 or 499.99)."
    )
    .optional(),
  purchase_date: isoDateSchema,
  delivery_date: isoDateSchema.nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  image_url: z.string().url().nullable().optional(),
  deadlines: z.array(deadlineInputSchema).max(10).default([]),
});

export const policyPresetAdminSchema = z.object({
  id: z.string().uuid().optional(),
  seller: z.string().trim().min(1).max(80),
  category: z.string().trim().min(1).max(60),
  return_days: z.number().int().min(0).max(365).nullable(),
  replacement_days: z.number().int().min(0).max(365).nullable(),
  exchange_days: z.number().int().min(0).max(365).nullable().optional(),
  default_warranty_months: z.number().int().min(0).max(120).nullable(),
  policy_type: z
    .enum(["return", "replacement", "exchange", "mixed", "unknown"])
    .nullable()
    .optional(),
  confidence_level: z.enum(["verified", "provisional", "unverified"]),
  is_verified: z.boolean(),
  source_url: z.string().url().nullable().optional(),
  note: z.string().trim().max(500).nullable().optional(),
  verified_at: isoDateSchema.nullable().optional(),
  is_active: z.boolean().optional(),
});

export type DeadlineInput = z.infer<typeof deadlineInputSchema>;
export type PurchasePayloadInput = z.infer<typeof purchasePayloadSchema>;
export type PolicyPresetAdminInput = z.infer<typeof policyPresetAdminSchema>;

