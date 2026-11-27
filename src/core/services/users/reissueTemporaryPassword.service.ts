import type { ErrorCode } from "@/core/types/action-result";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { generateTemporaryPassword } from "@/core/services/users/temporaryPassword";
import type { ReissueTemporaryPasswordData } from "@/core/types/users/reissueTemporaryPassword.types";

type SessionClient = Awaited<ReturnType<typeof createClient>>;
type ReissueErrorCode = Extract<
  ErrorCode,
  "CONFLICT" | "FORBIDDEN" | "INTERNAL_ERROR" | "NOT_FOUND"
>;

export type ReissueTemporaryPasswordResult =
  | { ok: true; data: ReissueTemporaryPasswordData }
  | { ok: false; code: ReissueErrorCode };

export async function reissueTemporaryPassword(
  userId: string,
  actorId: string,
  supabase: SessionClient,
): Promise<ReissueTemporaryPasswordResult> {
  if (userId === actorId) {
    return { ok: false, code: "FORBIDDEN" };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("status, must_change_password")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) return { ok: false, code: "INTERNAL_ERROR" };
  if (!profile) return { ok: false, code: "NOT_FOUND" };
  if (profile.status !== "active" || !profile.must_change_password) {
    return { ok: false, code: "FORBIDDEN" };
  }

  const { data: assignedRoles, error: rolesError } = await supabase
    .from("user_roles")
    .select("role_id")
    .eq("user_id", userId);

  if (rolesError) return { ok: false, code: "INTERNAL_ERROR" };
  if (!assignedRoles?.length) {
    return { ok: false, code: "CONFLICT" };
  }

  const { data: assignedRoleData, error: roleError } = await supabase
    .from("roles")
    .select("code, is_active")
    .in(
      "id",
      assignedRoles.map(({ role_id }) => role_id),
    );

  if (roleError) return { ok: false, code: "INTERNAL_ERROR" };
  const activeRoles = (assignedRoleData ?? []).filter((role) => role.is_active);
  if (
    activeRoles.length === 0 ||
    activeRoles.some(
      (role) => role.code !== "admin" && role.code !== "member",
    )
  ) {
    return { ok: false, code: "FORBIDDEN" };
  }

  if (activeRoles.some((role) => role.code === "member")) {
    const { data: member, error: memberError } = await supabase
      .from("members")
      .select("is_active")
      .eq("profile_id", userId)
      .maybeSingle();

    if (memberError) return { ok: false, code: "INTERNAL_ERROR" };
    if (!member?.is_active) return { ok: false, code: "FORBIDDEN" };
  }

  const requiredPermissions = new Set(
    activeRoles.map((role) =>
      role.code === "admin" ? "roles.manage" : "members.manage",
    ),
  );
  for (const requiredPermission of requiredPermissions) {
    const { data: canManageRole, error: permissionError } =
      await supabase.rpc("has_permission", {
        p_code: requiredPermission,
      });

    if (permissionError) return { ok: false, code: "INTERNAL_ERROR" };
    if (!canManageRole) return { ok: false, code: "FORBIDDEN" };
  }

  const admin = createAdminClient();
  const { data: authData, error: authLookupError } =
    await admin.auth.admin.getUserById(userId);

  if (authLookupError || !authData.user) {
    return { ok: false, code: "INTERNAL_ERROR" };
  }

  const { data: markedProfile, error: markError } = await supabase
    .from("profiles")
    .update({ must_change_password: true })
    .eq("id", userId)
    .eq("status", "active")
    .select("id")
    .maybeSingle();

  if (markError) return { ok: false, code: "INTERNAL_ERROR" };
  if (!markedProfile) return { ok: false, code: "CONFLICT" };

  const temporaryPassword = generateTemporaryPassword();
  const { error: updateError } = await admin.auth.admin.updateUserById(
    userId,
    {
      password: temporaryPassword,
      app_metadata: {
        ...authData.user.app_metadata,
        must_change_password: true,
      },
    },
  );

  if (updateError) {
    console.error("reissueTemporaryPassword: auth update failed", {
      userId,
      errorCode: updateError.code,
    });
    return { ok: false, code: "INTERNAL_ERROR" };
  }

  return {
    ok: true,
    data: { userId, temporaryPassword },
  };
}
