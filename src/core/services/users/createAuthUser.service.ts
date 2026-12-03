import type { CreateUserParsedInput } from "@/core/schemas/users/createUser.schema";
import type { CreateUserErrorCode } from "./createUser.types";
import { generateTemporaryPassword } from "@/core/services/users/temporaryPassword";
import { createAdminClient } from "@/lib/supabase/admin";

export async function createAuthUser(
  input: CreateUserParsedInput,
): Promise<{ ok: true; userId: string; temporaryPassword: string } | { ok: false; code: CreateUserErrorCode; message?: string }> {
  const temporaryPassword = generateTemporaryPassword();
  const admin = createAdminClient();
  const { data: createdAuthUser, error: createAuthError } =
    await admin.auth.admin.createUser({
      email: input.email,
      password: temporaryPassword,
      email_confirm: true,
      user_metadata: {
        name: input.name,
        last_name: input.lastName,
        phone: input.phone ?? null,
      },
      app_metadata: {
        status: "pending",
        must_change_password: true,
      },
    });

  if (createAuthError || !createdAuthUser.user) {
    if (
      createAuthError?.code === "email_exists" ||
      createAuthError?.code === "user_already_exists"
    ) {
      return {
        ok: false,
        code: "CONFLICT",
        message: "Ya existe una cuenta con ese email.",
      };
    }

    return { ok: false, code: "INTERNAL_ERROR" };
  }

  return { ok: true, userId: createdAuthUser.user.id, temporaryPassword };
}