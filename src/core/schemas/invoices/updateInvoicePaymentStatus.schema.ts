import { z } from "zod";

export const updateInvoicePaymentStatusSchema = z.strictObject({
  invoiceId: z.string().uuid(),
  isPaid: z.boolean(),
});
