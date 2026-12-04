import z from "zod"

export const createLinkSchema = z.object({
  item: z.object({
    name: z.string().trim().min(2, "Product name must be at least 2 characters").max(120, "Product name is too long"),
    description: z.string().trim().max(1000, "Description is too long").default(""),
    quantity: z.number().int("Quantity must be a whole number").min(1, "Quantity must be at least 1").max(1000, "Quantity is too large"),
    unit_price: z.number().positive("Unit price must be greater than zero"),
    pictures: z
      .array(z.object({ url: z.string().url("Enter a valid picture URL"), public_id: z.string().min(1) }))
      .max(5, "Maximum of 5 pictures")
      .default([]),
  }),
  total_price: z.number().optional(),
});