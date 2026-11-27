import { z } from "zod";

export const changeTemporaryPasswordSchema = z
  .strictObject({
    newPassword: z
      .string({ error: "La contraseña es obligatoria" })
      .min(8, { error: "La contraseña debe tener al menos 8 caracteres" })
      .max(72, { error: "La contraseña no puede superar los 72 caracteres" }),
    confirmPassword: z
      .string({ error: "La confirmación es obligatoria" })
      .min(1, { error: "La confirmación es obligatoria" }),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ["confirmPassword"],
    error: "Las contraseñas no coinciden",
  });

export type ChangeTemporaryPasswordInput = z.infer<
  typeof changeTemporaryPasswordSchema
>;
