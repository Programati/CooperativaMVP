import { z } from "zod";

export const reissueTemporaryPasswordSchema = z.strictObject({
  userId: z.uuid({ error: "El usuario no es válido" }),
});

export type ReissueTemporaryPasswordInput = z.infer<
  typeof reissueTemporaryPasswordSchema
>;
