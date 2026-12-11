import { z } from "zod";

export const confirmDeliverySchema = z.object({
  reference: z.string().trim().toUpperCase().min(1, "Reference is required"),
  delivery_code: z.string().trim().min(6, "Delivery code must be at least 6 characters"),
});
