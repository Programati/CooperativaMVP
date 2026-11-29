import { z } from "zod";

export const getUserSchema = z.object({
  userId: z.string().uuid(),
});

export type GetUserInput = z.infer<typeof getUserSchema>;
