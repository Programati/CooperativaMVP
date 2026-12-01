import { z } from "zod";

export const listUsersSchema = z.object({
  search: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((value) => value || undefined),
  roleCode: z.preprocess(
    (value) => (value === "all" || value === "" ? undefined : value),
    z.enum(["admin", "member"]).optional(),
  ),
  status: z.preprocess(
    (value) => (value === "all" || value === "" ? undefined : value),
    z.enum(["pending", "active", "inactive"]).optional(),
  ),
});

export type ListUsersInput = z.infer<typeof listUsersSchema>;
