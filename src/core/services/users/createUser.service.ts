import type { ErrorCode } from "@/core/types/action-result";
import type { CreateUserParsedInput } from "@/core/schemas/users/createUser.schema";
import { generateTemporaryPassword } from "@/core/services/users/temporaryPassword";
import type { CreateUserData } from "@/core/types/users/createUser.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type SessionClient = Awaited<ReturnType<typeof createClient>>;
type CreateUserErrorCode = Extract<
  ErrorCode,
  "CONFLICT" | "FORBIDDEN" | "INTERNAL_ERROR" | "VALIDATION_ERROR"
>;

export type CreateUserResult =
  | { ok: true; data: CreateUserData }
  | {
      ok: false;
      code: CreateUserErrorCode;
      message?: string;
    };

type ProvisionState = "committed" | "rolled-back" | "unknown";

const SERVICE_ERROR_MESSAGES: Record<CreateUserErrorCode, string> = {
  CONFLICT: "Ya existe una cuenta o un dato de socio con esos datos.",
  FORBIDDEN: "No tienes permiso para realizar esta acción",
  INTERNAL_ERROR: "Error inesperado. Inténtalo de nuevo",
  VALIDATION_ERROR: "Revisa los datos ingresados",
};

function mapProvisionError(code?: string): CreateUserErrorCode {
  if (code === "42501") return "FORBIDDEN";
  if (code === "23505") return "CONFLICT";
  if (code === "23502" || code === "23514") return "VALIDATION_ERROR";
  return "INTERNAL_ERROR";
}

async function getProvisionState(
  supabase: SessionClient,
  userId: string,
  roleId: string,
  role: CreateUserParsedInput["role"],
): Promise<ProvisionState> {
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("status, must_change_password")
    .eq("id", userId)
    .maybeSingle();

  if (profileError || !profile) return "unknown";

  const { data: assignedRoles, error: rolesError } = await supabase
    .from("user_roles")
    .select("role_id")
    .eq("user_id", userId);

  if (rolesError || !assignedRoles) return "unknown";

  let member: { id: string; is_active: boolean } | null = null;
  if (role === "member") {
    const { data, error } = await supabase
      .from("members")
      .select("id, is_active")
      .eq("profile_id", userId)
      .maybeSingle();

    if (error) return "unknown";
    member = data;
  }

  const isCommitted =
    profile.status === "pending" &&
    profile.must_change_password &&
    assignedRoles.length === 1 &&
    assignedRoles[0]?.role_id === roleId &&
    (role === "admin" || member?.is_active === true);
  if (isCommitted) return "committed";

  const isRolledBack =
    profile.status === "pending" &&
    assignedRoles.length === 0 &&
    (role === "admin" || member === null);

  return isRolledBack ? "rolled-back" : "unknown";
}

export async function createUser(
  input: CreateUserParsedInput,
  supabase: SessionClient,
): Promise<CreateUserResult> {
  const { data: role, error: roleError } = await supabase
    .from("roles")
    .select("id")
    .eq("code", input.role)
    .eq("is_active", true)
    .maybeSingle();

  if (roleError) {
    return { ok: false, code: "INTERNAL_ERROR" };
  }

  if (!role) {
    return {
      ok: false,
      code: "CONFLICT",
      message: "El rol seleccionado no está disponible.",
    };
  }

  if (input.role === "member") {
    const { data: memberNumber, error: memberNumberError } = await supabase
      .from("members")
      .select("id")
      .eq("member_number", input.member.memberNumber)
      .maybeSingle();

    if (memberNumberError) {
      return { ok: false, code: "INTERNAL_ERROR" };
    }

    if (memberNumber) {
      return {
        ok: false,
        code: "CONFLICT",
        message: "El número de socio ya está registrado.",
      };
    }

    const { data: documentNumber, error: documentNumberError } = await supabase
      .from("members")
      .select("id")
      .eq("document_number", input.member.documentNumber)
      .maybeSingle();

    if (documentNumberError) {
      return { ok: false, code: "INTERNAL_ERROR" };
    }

    if (documentNumber) {
      return {
        ok: false,
        code: "CONFLICT",
        message: "El documento ya está registrado.",
      };
    }
  }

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

  const userId = createdAuthUser.user.id;
  let rpcErrorCode: string | undefined;

  try {
    const provisionParams =
      input.role === "member"
        ? {
            p_user_id: userId,
            p_role: input.role,
            p_member_number: input.member.memberNumber,
            p_document_number: input.member.documentNumber,
          }
        : {
            p_user_id: userId,
            p_role: input.role,
          };
    const { error } = await supabase.rpc("provision_user", provisionParams);

    if (!error) {
      return {
        ok: true,
        data: { userId, temporaryPassword },
      };
    }

    rpcErrorCode = error.code;
  } catch {
    // A transport failure can happen after the transaction committed.
  }

  const provisionState = await getProvisionState(
    supabase,
    userId,
    role.id,
    input.role,
  );

  if (provisionState === "committed") {
    return {
      ok: true,
      data: { userId, temporaryPassword },
    };
  }

  if (provisionState !== "rolled-back") {
    console.error("createUser: could not reconcile provisioning state", {
      userId,
    });
    return { ok: false, code: "INTERNAL_ERROR" };
  }

  const { error: deleteAuthError } =
    await admin.auth.admin.deleteUser(userId);

  if (deleteAuthError) {
    console.error("createUser: auth compensation failed", {
      userId,
      errorCode: deleteAuthError.code,
    });
    return { ok: false, code: "INTERNAL_ERROR" };
  }

  const code = mapProvisionError(rpcErrorCode);
  return {
    ok: false,
    code,
    message: SERVICE_ERROR_MESSAGES[code],
  };
}
