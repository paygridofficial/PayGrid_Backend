import { z } from "zod";

export const createLinkSchema = z.object({
  item: z.string().trim().min(2, "Item must be at least 2 characters").max(120, "Item is too long"),
  amount: z.number().int("Amount must be a whole number").min(2000, "Minimum amount is 2000").max(10_000_000, "Amount is too large"),
});

export const payLinkSchema = z.object({
  name: z.string().trim().min(3, "Name must be at least 3 characters").max(80, "Name is too long"),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
});