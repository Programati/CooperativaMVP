import { z } from "zod";

export const changeUserStatusSchema = z.object({
  userId: z.string().uuid(),
  status: z.enum(["active", "inactive"]),
});

export type ChangeUserStatusInput = z.infer<typeof changeUserStatusSchema>;
