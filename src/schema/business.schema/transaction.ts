import { z } from "zod";

export const createLinkSchema = z.object({
  name: z.string().trim().min(2, "Product name must be at least 2 characters").max(120, "Product name is too long"),
  description: z.string().trim().max(1000, "Description is too long").default(""),
  quantity: z.coerce.number().int("Quantity must be a whole number").min(1, "Quantity must be at least 1").max(1000, "Quantity is too large"),
  duration: z.coerce.number().int("Duration must be a whole number").min(1, "Duration must be at least 1").max(14, "Duration is too large"),
  unit_price: z.coerce.number().positive("Unit price must be greater than zero"),
});

export const payLinkSchema = z.object({
  name: z
  .string("Full name is required")
  .trim()
  .min(3, "Full name must be at least 3 characters")
  .max(80, "Full name is too long")
  .regex(
    /^[A-Za-z]+(?:[-' ][A-Za-z]+)*[ ]+[A-Za-z]+(?:[-'][A-Za-z]+)*$/,
    "Please enter your full name"
  ),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phone_number: z.string().regex(/^0[789][01]\d{8}$/, "Enter a valid phone-number"),
});

export const trackingSchema = z.object({
  trackingId: z.string("Tracking ID is required").trim()
});

export const verifyTransactionOtpSchema = z.object({
  email: z.string().email("Enter a valid email"),
  otp: z.string().length(6, "OTP must be 6 characters long")
});


export const shippedSchema = z.object({
  courrier_name: z.string().trim().min(2, "Courrier name must be at least 2 characters"),
  courrier_phone: z.string().regex(/^0[789][01]\d{8}$/, "Enter a valid phone-number"),
});