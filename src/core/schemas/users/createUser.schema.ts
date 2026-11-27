import { z } from "zod";

const commonFields = {
  email: z
    .string({ error: "El email es obligatorio" })
    .trim()
    .min(1, { error: "El email es obligatorio" })
    .pipe(z.email({ error: "El email no tiene un formato válido" })),
  name: z
    .string({ error: "El nombre es obligatorio" })
    .trim()
    .min(2, { error: "El nombre debe tener al menos 2 caracteres" })
    .max(50, { error: "El nombre no puede superar los 50 caracteres" }),
  lastName: z
    .string({ error: "El apellido es obligatorio" })
    .trim()
    .min(2, { error: "El apellido debe tener al menos 2 caracteres" })
    .max(50, { error: "El apellido no puede superar los 50 caracteres" }),
  phone: z
    .union([
      z.string().trim().max(30, {
        error: "El teléfono no puede superar los 30 caracteres",
      }),
      z.null(),
    ])
    .optional()
    .transform((value) => value || null),
};

const memberFields = z.strictObject({
  memberNumber: z
    .string({ error: "El número de socio es obligatorio" })
    .trim()
    .min(1, { error: "El número de socio es obligatorio" })
    .max(30, { error: "El número de socio no puede superar los 30 caracteres" }),
  documentNumber: z
    .string({ error: "El documento es obligatorio" })
    .trim()
    .min(6, { error: "El documento debe tener al menos 6 caracteres" })
    .max(20, { error: "El documento no puede superar los 20 caracteres" }),
});

export const createUserSchema = z.discriminatedUnion("role", [
  z.strictObject({
    ...commonFields,
    role: z.literal("admin"),
  }),
  z.strictObject({
    ...commonFields,
    role: z.literal("member"),
    member: memberFields,
  }),
]);

export type CreateUserInput = z.input<typeof createUserSchema>;
export type CreateUserParsedInput = z.output<typeof createUserSchema>;
