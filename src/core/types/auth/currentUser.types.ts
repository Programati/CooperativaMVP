import type { RoleCode } from "@/core/types/auth/signIn.types";

export type CurrentUser = {
  id: string;
  email: string;
  name: string;
  lastName: string;
  role: RoleCode;
  mustChangePassword: boolean;
};
