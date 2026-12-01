import { z } from "zod";

export const invoiceNumberSchema = z
  .string({ error: "Ingresa el número de factura" })
  .trim()
  .min(1, { error: "Ingresa el número de factura" })
  .max(50, { error: "El número de factura no puede superar los 50 caracteres" });

