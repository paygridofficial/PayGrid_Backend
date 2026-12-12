import { z } from "zod";
import { DISPUTE_OUTCOMES, DISPUTE_REASONS, DISPUTE_STATUSES, RETURN_CONDITIONS } from "../../interface/client.interface/dispute";
export const DISPUTE_SORT_FIELDS = ["createdAt", "updatedAt", "status", "respondBy"] as const;
export type DisputeSortField = (typeof DISPUTE_SORT_FIELDS)[number];

export const createDisputeSchema = z.object({
  reference: z.string().trim().min(1, "Order reference is required").max(40, "Order reference is too long")
    .transform((value) => value.toUpperCase()),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phone: z.string().trim().min(10, "Enter a valid phone number").max(20, "Enter a valid phone number"),
  reason: z.enum(DISPUTE_REASONS, { message: "Choose a valid reason" }),
  description: z.string().trim().min(10, "Describe the problem in at least 10 characters").max(1000, "Description must be 1000 characters or less"),
});

export const replyDisputeSchema = z.object({
  message: z.string().trim().min(5, "Message must be at least 5 characters").max(1000, "Message must be 1000 characters or less"),
});

export const resolveDisputeSchema = z.object({
  outcome: z.enum(DISPUTE_OUTCOMES, { message: "Outcome must be release, refund or split" }),
  refundAmount: z.coerce.number().positive("Refund amount must be greater than zero").optional(),
  reason: z.string().trim().min(5, "Please give a short reason for the decision").max(1000, "Reason must be 1000 characters or less"),
}).superRefine((value, ctx) => {
  if (value.outcome === "split" && value.refundAmount === undefined) {
    ctx.addIssue({ code: "custom", path: ["refundAmount"], message: "Refund amount is required for a split" });
  }
});

export const listDisputesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  limit: z.coerce.number().int().min(1).max(100).catch(20),
  status: z.enum(DISPUTE_STATUSES).optional().catch(undefined),
  sortBy: z.enum(DISPUTE_SORT_FIELDS).catch("createdAt"),
  order: z.enum(["asc", "desc"]).catch("desc"),
});

export const lookupDisputeSchema = z.object({
  reference: z.string().trim().min(1, "Order reference is required").max(40, "Order reference is too long")
    .transform((value) => value.toUpperCase()),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
});

export const requireReturnSchema = z.object({
  reason: z.string().trim().min(5, "Please give a short reason for the return").max(1000, "Reason must be 1000 characters or less"),
  returnAddress: z.string().trim().min(5, "Enter a valid return address").max(250, "Return address is too long").optional(),
});

export const shipReturnSchema = z.object({
  reference: z.string().trim().min(1, "Order reference is required").max(40, "Order reference is too long")
    .transform((value) => value.toUpperCase()),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  courierName: z.string().trim().min(2, "Enter the courier or rider name").max(100, "Courier name is too long"),
  courierPhone: z.string().trim().min(10, "Enter a valid courier phone number").max(20, "Enter a valid courier phone number"),
  waybill: z.string().trim().min(3, "Enter the waybill or tracking number").max(60, "Waybill number is too long"),
});

export const receiveReturnSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "The return code is 6 digits"),
  condition: z.enum(RETURN_CONDITIONS, { message: "Condition must be as_expected or problem" }),
  message: z.string().trim().max(1000, "Message must be 1000 characters or less").optional(),
});

export const notReceivedSchema = z.object({
  message: z.string().trim().min(5, "Tell us what happened in at least 5 characters").max(1000, "Message must be 1000 characters or less"),
  addressConfirmed: z
    .union([z.boolean(), z.enum(["true", "false"])])
    .transform((value) => value === true || value === "true")
    .refine((value) => value, "Confirm that the return address is correct"),
});