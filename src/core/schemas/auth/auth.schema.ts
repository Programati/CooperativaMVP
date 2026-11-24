import { z } from "zod";

export const signInSchema = z.object({
  email: z
    .string({ error: "El email es obligatorio" })
    .trim()
    .min(1, { error: "El email es obligatorio", abort: true })
    .pipe(z.email({ error: "El email no tiene un formato válido" })),
  password: z
    .string({ error: "La contraseña es obligatoria" })
    .min(1, { error: "La contraseña es obligatoria", abort: true }),
});

export type SignInInput = z.infer<typeof signInSchema>;
