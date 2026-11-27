import { cache } from "react";
import { connection } from "next/server";

import type { ErrorCode } from "@/core/types/action-result";
import type { CurrentUser } from "@/core/types/auth/currentUser.types";
import type { RoleCode } from "@/core/types/auth/signIn.types";
import { createClient } from "@/lib/supabase/server";

type GetCurrentUserErrorCode = Extract<
  ErrorCode,
  "UNAUTHORIZED" | "FORBIDDEN" | "INTERNAL_ERROR"
>;

export type GetCurrentUserResult =
  | { ok: true; data: CurrentUser }
  | { ok: false; code: GetCurrentUserErrorCode };

// Si el usuario tiene varios roles, gana el primero de la lista.
const ROLE_PRIORITY: readonly RoleCode[] = ["admin", "member"];

// cache(): layout y página comparten una sola consulta por request.
export const getCurrentUser = cache(async (): Promise<GetCurrentUserResult> => {
  await connection();

  const supabase = await createClient();

  // getUser() valida el token con Supabase (no usar getSession()).
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    const isServerFailure =
      authError !== null &&
      (authError.name === "AuthRetryableFetchError" ||
        (authError.status ?? 0) >= 500);
    return {
      ok: false,
      code: isServerFailure ? "INTERNAL_ERROR" : "UNAUTHORIZED",
    };
  }

  // 1. Perfil: se verifica el estado antes de leer roles (RLS exige cuenta activa).
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("name, last_name, status, must_change_password")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) return { ok: false, code: "INTERNAL_ERROR" };
  if (profile?.status !== "active") return { ok: false, code: "FORBIDDEN" };

  // 2. Roles activos.
  const { data: userRoles, error: rolesError } = await supabase
    .from("user_roles")
    .select("roles(code, is_active)")
    .eq("user_id", user.id);

  if (rolesError) return { ok: false, code: "INTERNAL_ERROR" };

  const activeCodes = (userRoles ?? []).flatMap(({ roles }) =>
    roles && roles.is_active ? [roles.code] : [],
  );

  const role = ROLE_PRIORITY.find((code) => activeCodes.includes(code));
  if (!role) return { ok: false, code: "FORBIDDEN" };

  return {
    ok: true,
    data: {
      id: user.id,
      email: user.email ?? "",
      name: profile.name,
      lastName: profile.last_name,
      role,
      mustChangePassword: profile.must_change_password,
    },
  };
});
