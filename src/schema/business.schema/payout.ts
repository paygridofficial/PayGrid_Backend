import { z } from "zod";

export const payoutSchema = z.object({
  amount: z.coerce
    .number("Amount is required")
    .positive("Amount must be greater than zero")
    .refine((value) => Math.round(value * 100) === value * 100 || Number.isInteger(Number((value * 100).toFixed(6))), {
      message: "Amount can have at most 2 decimal places",
    }),
});
