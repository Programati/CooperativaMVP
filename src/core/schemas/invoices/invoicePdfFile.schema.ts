import { z } from "zod";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export const invoicePdfFileSchema = z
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
