import { z } from "zod";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

const invoiceFileSchema = z
  .instanceof(File, { error: "Adjunta un archivo PDF" })
  .refine((file) => file.size > 0, {
    error: "El archivo no puede estar vacío",
  })
  .refine((file) => file.size <= MAX_FILE_SIZE, {
    error: "El PDF no puede superar los 10 MiB",
  })
  .refine((file) => file.type === "application/pdf", {
    error: "El archivo debe ser un PDF",
  })
  .refine(
    async (file) => (await file.slice(0, 1024).text()).includes("%PDF-"),
    { error: "El archivo no tiene una firma PDF válida" },
  );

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
  period: z
    .string({ error: "Selecciona un período" })
    .regex(PERIOD_PATTERN, { error: "Selecciona un mes válido" })
    .refine((value) => Number(value.slice(0, 4)) > 0, {
      error: "Selecciona un año válido",
    })
    .transform((value) => `${value}-01`),
  file: invoiceFileSchema,
});

export type CreateInvoiceInput = z.input<typeof createInvoiceSchema>;
export type CreateInvoiceParsedInput = z.output<typeof createInvoiceSchema>;
