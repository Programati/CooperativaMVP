import { z } from "zod";

export const searchInvoiceMembersSchema = z.object({
  search: z
    .string({ error: "Escribe un término de búsqueda" })
    .trim()
    .min(2, { error: "Escribe al menos 2 caracteres" })
    .max(100, { error: "La búsqueda no puede superar los 100 caracteres" }),
});

export type SearchInvoiceMembersInput = z.infer<
  typeof searchInvoiceMembersSchema
>;
