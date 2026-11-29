import type { SupabaseClient } from "@supabase/supabase-js";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import type { ActionResult } from "@/core/types/action-result";
import type { Database } from "@/core/types/database.types";
import type {
  UserDetail,
  UserDetailMember,
  UserDetailRole,
} from "@/core/types/users/getUser.types";
import { createAdminClient } from "@/lib/supabase/admin";

type RoleRelation = {
  code: string;
  name: string;
};

/**
 * Obtiene el detalle de un usuario por ID, incluyendo datos de socio solo si
 * el consultante cuenta con el permiso `members.manage`.
 */
export async function getUser(
  supabase: SupabaseClient<Database>,
  userId: string,
  canReadMember: boolean,
): Promise<ActionResult<UserDetail>> {
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, name, last_name, phone, status")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) {
    return {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: ERROR_MESSAGES.INTERNAL_ERROR,
      },
    };
  }

  if (!profile) {
    return {
      ok: false,
      error: {
        code: "NOT_FOUND",
        message: "No se encontró el usuario solicitado",
      },
    };
  }

  const { data: userRoles, error: rolesError } = await supabase
    .from("user_roles")
    .select("roles(code, name)")
    .eq("user_id", userId);

  if (rolesError) {
    return {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: ERROR_MESSAGES.INTERNAL_ERROR,
      },
    };
  }

  const roles: UserDetailRole[] = [];
  for (const row of userRoles ?? []) {
    const rel = row.roles as RoleRelation | RoleRelation[] | null;
    if (Array.isArray(rel)) {
      for (const item of rel) {
        roles.push({ code: item.code, name: item.name });
      }
    } else if (rel) {
      roles.push({ code: rel.code, name: rel.name });
    }
  }

  let member: UserDetailMember | null | undefined;
  if (canReadMember) {
    const { data: memberRow, error: memberError } = await supabase
      .from("members")
      .select("id, member_number, document_number, is_active")
      .eq("profile_id", userId)
      .maybeSingle();

    if (memberError) {
      return {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: ERROR_MESSAGES.INTERNAL_ERROR,
        },
      };
    }

    member = memberRow
      ? {
          id: memberRow.id,
          memberNumber: memberRow.member_number,
          documentNumber: memberRow.document_number,
          isActive: memberRow.is_active,
        }
      : null;
  }

  const adminClient = createAdminClient();
  const { data: authData, error: authUserError } =
    await adminClient.auth.admin.getUserById(userId);

  if (authUserError || !authData.user?.email) {
    return {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: ERROR_MESSAGES.INTERNAL_ERROR,
      },
    };
  }

  const detail: UserDetail = {
    id: profile.id,
    name: profile.name,
    lastName: profile.last_name,
    email: authData.user.email,
    phone: profile.phone,
    status: profile.status,
    roles,
    ...(canReadMember ? { member } : {}),
  };

  return {
    ok: true,
    data: detail,
    message: "Usuario consultado",
  };
}
