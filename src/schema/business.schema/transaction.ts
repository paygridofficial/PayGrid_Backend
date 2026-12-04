import { z } from "zod";

export const createLinkSchema = z.object({
  item: z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(120, "Name is too long"),
    description: z.string().trim().min(10, "Description must be at least 10 characters").max(120, "Description is too long"),
    quantity: z.number().int("Quantity must be a whole number").min(1, "Minimum amount is 1"),
    unit_price: z.number().int("Unit price must be a whole number").min(1, "Minimum unit price is 1"),
    pictures: z.array(
      z.object({
        url: z.string().url("Invalid picture URL"),
        public_id: z.string().min(1, "Picture public ID is required"),
      })
    )
  }),
  amount: z.number().int("Amount must be a whole number").min(2000, "Minimum amount is 2000").max(10_000_000, "Amount is too large"),
});

export const payLinkSchema = z.object({
  name: z.string().trim().min(3, "Name must be at least 3 characters").max(80, "Name is too long"),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
});