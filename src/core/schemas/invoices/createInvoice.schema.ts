import { z } from "zod";

import { invoicePdfFileSchema } from "@/core/schemas/invoices/invoicePdfFile.schema";

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export const createInvoiceSchema = z.strictObject({
  memberId: z
    .string({ error: "Selecciona un socio" })
    .uuid({ error: "Selecciona un socio válido" }),
  invoiceNumber: z
    .string({ error: "El número de factura es obligatorio" })
    .trim()
    .min(1, { error: "El número de factura es obligatorio" })
    .max(50, {
      error: "El número de factura no puede superar los 50 caracteres",
    }),
  amount: z
    .string({ error: "Ingresa el monto" })
    .trim()
    .regex(/^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/, {
      error: "Ingresa un monto válido con hasta 2 decimales",
    })
    .transform(Number)
    .refine((amount) => Number.isFinite(amount) && amount > 0, {
      error: "El monto debe ser mayor que cero",
    }),
  isPaid: z
    .enum(["true", "false"], {
      error: "Selecciona el estado de pago",
    })
    .transform((value) => value === "true"),
  period: z
    .string({ error: "Selecciona un período" })
    .regex(PERIOD_PATTERN, { error: "Selecciona un mes válido" })
    .refine((value) => Number(value.slice(0, 4)) > 0, {
      error: "Selecciona un año válido",
    })
    .transform((value) => `${value}-01`),
  file: invoicePdfFileSchema,
});

export type CreateInvoiceInput = z.input<typeof createInvoiceSchema>;
export type CreateInvoiceParsedInput = z.output<typeof createInvoiceSchema>;
