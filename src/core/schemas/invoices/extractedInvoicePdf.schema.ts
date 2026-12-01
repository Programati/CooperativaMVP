import { z } from "zod";

export const extractedInvoicePdfSchema = z.strictObject({
  memberNumber: z
    .string()
    .trim()
    .min(1)
    .max(30),
  documentNumber: z
    .string()
    .trim()
    .min(6)
    .max(20),
  invoiceNumber: z
    .string()
    .trim()
    .min(1)
    .max(50),
  period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  amount: z
    .string()
    .regex(/^(?:0|[1-9]\d{0,9})\.\d{2}$/)
    .refine((amount) => Number(amount) > 0),
});

export type ExtractedInvoicePdfData = z.infer<
  typeof extractedInvoicePdfSchema
>;
