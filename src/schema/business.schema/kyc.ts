import z from "zod";

export const kycSchema = z.object({
  firstname: z.string().trim().min(3, "First name must be at least 3 characters"),
  lastname: z.string().trim().min(3, "Last name must be at least 3 characters"),
  kyc: z.object({
    verification_consent: z.literal(true, { message: "Verification consent is required" }),
    id: z.string().trim().regex(/^\d{11}$/, "ID must be 11 digits"),
    type: z.enum(["NIN", "BVN"], { message: "Type must be NIN or BVN" }),
  }),
  bank: z.object({
    bank_name: z.string().trim().min(2, "Bank name must be at least 2 characters"),
    account_name: z.string().trim().min(3, "Account name must be at least 3 characters"),
    account_number: z.string().trim().regex(/^\d{10}$/, "Account number must be 10 digits"),
    bank_code: z.string().trim().regex(/^\d+$/, "Bank code must contain digits only"),
  }),
});
