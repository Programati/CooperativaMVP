import type { SupabaseClient } from "@supabase/supabase-js";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import type { ActionResult } from "@/core/types/action-result";
import type { Database } from "@/core/types/database.types";
import type {
  UserDetail,
  UserDetailMember,
  UserDetailRole,
} from "@/core/types/users/getUser.types";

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
  const [
    { data: profile, error: profileError },
    { data: userRoles, error: rolesError },
    memberResult,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, email, name, last_name, phone, status")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("user_roles")
      .select("roles(code, name)")
      .eq("user_id", userId),
    canReadMember
      ? supabase
          .from("members")
          .select("id, member_number, document_number, is_active")
          .eq("profile_id", userId)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (profileError || rolesError || memberResult.error) {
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
    member = memberResult.data
      ? {
          id: memberResult.data.id,
          memberNumber: memberResult.data.member_number,
          documentNumber: memberResult.data.document_number,
          isActive: memberResult.data.is_active,
        }
      : null;
  }

  const detail: UserDetail = {
    id: profile.id,
    name: profile.name,
    lastName: profile.last_name,
    email: profile.email,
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
