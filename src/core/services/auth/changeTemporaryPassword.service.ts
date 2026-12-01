import type { ErrorCode, FieldErrors } from "@/core/types/action-result";
import type { ChangeTemporaryPasswordInput } from "@/core/schemas/auth/changeTemporaryPassword.schema";
import {
  ROLE_HOME,
  type RoleCode,
} from "@/core/types/auth/signIn.types";
import type { ChangeTemporaryPasswordData } from "@/core/types/auth/changeTemporaryPassword.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type SessionClient = Awaited<ReturnType<typeof createClient>>;
type ChangePasswordErrorCode = Extract<
  ErrorCode,
  "FORBIDDEN" | "INTERNAL_ERROR" | "VALIDATION_ERROR"
>;

const ROLE_PRIORITY: readonly RoleCode[] = ["admin", "member"];

export type ChangeTemporaryPasswordResult =
  | { ok: true; data: ChangeTemporaryPasswordData }
  | {
      ok: false;
      code: ChangePasswordErrorCode;
      fieldErrors?: FieldErrors;
    };

export async function changeTemporaryPassword(
  input: ChangeTemporaryPasswordInput,
  userId: string,
  supabase: SessionClient,
): Promise<ChangeTemporaryPasswordResult> {
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("status, must_change_password")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) return { ok: false, code: "INTERNAL_ERROR" };
  if (
    (profile?.status !== "active" && profile?.status !== "pending") ||
    !profile.must_change_password
  ) {
    return { ok: false, code: "FORBIDDEN" };
  }

  const { data: assignedRoles, error: rolesError } = await supabase
    .from("user_roles")
    .select("role_id")
    .eq("user_id", userId);

  if (rolesError) return { ok: false, code: "INTERNAL_ERROR" };
  if (!assignedRoles?.length) {
    return { ok: false, code: "FORBIDDEN" };
  }

  const { data: assignedRoleData, error: roleError } = await supabase
    .from("roles")
    .select("code, is_active")
    .in(
      "id",
      assignedRoles.map(({ role_id }) => role_id),
    );

  if (roleError) return { ok: false, code: "INTERNAL_ERROR" };
  const activeRoleCodes = (assignedRoleData ?? []).flatMap((role) =>
    role.is_active && (role.code === "admin" || role.code === "member")
      ? [role.code]
      : [],
  );
  const roleCode = ROLE_PRIORITY.find((code) => activeRoleCodes.includes(code));

  if (!roleCode) {
    return { ok: false, code: "FORBIDDEN" };
  }

  const admin = createAdminClient();
  const { data: authData, error: authLookupError } =
    await admin.auth.admin.getUserById(userId);

  if (authLookupError || !authData.user) {
    return { ok: false, code: "INTERNAL_ERROR" };
  }

  const { error: metadataError } = await admin.auth.admin.updateUserById(
    userId,
    {
      app_metadata: {
        ...authData.user.app_metadata,
        must_change_password: false,
      },
    },
  );

  if (metadataError) return { ok: false, code: "INTERNAL_ERROR" };

  const { error: passwordError } = await supabase.auth.updateUser({
    password: input.newPassword,
  });

  if (passwordError) {
    if (
      passwordError.code === "weak_password" ||
      passwordError.code === "password_requirements_not_met"
    ) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        fieldErrors: {
          newPassword: ["La contraseña no cumple la política de seguridad"],
        },
      };
    }

    if (passwordError.code === "same_password") {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        fieldErrors: {
          newPassword: ["La nueva contraseña debe ser distinta a la actual"],
        },
      };
    }

    return { ok: false, code: "INTERNAL_ERROR" };
  }

  const { data: updatedProfile, error: updatedProfileError } = await supabase
    .from("profiles")
    .select("status, must_change_password")
    .eq("id", userId)
    .maybeSingle();

  if (
    updatedProfileError ||
    updatedProfile?.status !== "active" ||
    updatedProfile.must_change_password
  ) {
    return { ok: false, code: "INTERNAL_ERROR" };
  }

  const { data: refreshedSession, error: refreshError } =
    await supabase.auth.refreshSession();

  if (
    refreshError ||
    !refreshedSession.session ||
    refreshedSession.session.user.app_metadata.must_change_password === true
  ) {
    return { ok: false, code: "INTERNAL_ERROR" };
  }

  return {
    ok: true,
    data: { redirectTo: ROLE_HOME[roleCode] },
  };
}
