import type { SignInInput } from "@/core/schemas/auth/auth.schema";
import type { ErrorCode } from "@/core/types/action-result";
import {
  ROLE_HOME,
  type RoleCode,
  type SignInData,
} from "@/core/types/auth/signIn.types";
import { createClient } from "@/lib/supabase/server";

type SignInErrorCode = Extract<
  ErrorCode,
  "UNAUTHORIZED" | "FORBIDDEN" | "INTERNAL_ERROR"
>;

export type SignInResult =
  | { ok: true; data: SignInData }
  | { ok: false; code: SignInErrorCode };

// Códigos de Supabase Auth que equivalen a "no puede entrar":
// credenciales inválidas o cuenta bloqueada (ban_duration).
const REJECTED_AUTH_CODES: readonly string[] = [
  "invalid_credentials",
  "user_banned",
];

// Si el usuario tiene varios roles, gana el primero de la lista.
const ROLE_PRIORITY: readonly RoleCode[] = ["admin", "member"];

export async function signIn(input: SignInInput): Promise<SignInResult> {
  const supabase = await createClient();

  const { data: auth, error: authError } =
    await supabase.auth.signInWithPassword({
      email: input.email,
      password: input.password,
    });

  if (authError || !auth.user) {
    const isRejected =
      authError?.code !== undefined &&
      REJECTED_AUTH_CODES.includes(authError.code);
    return { ok: false, code: isRejected ? "UNAUTHORIZED" : "INTERNAL_ERROR" };
  }

  // Desde aquí las credenciales son válidas: si algo falla, se cierra la sesión.
  // scope "local" para no cerrar las demás sesiones del usuario.
  async function failAfterSignIn(code: SignInErrorCode): Promise<SignInResult> {
    await supabase.auth.signOut({ scope: "local" });
    return { ok: false, code };
  }

  // 1 y 2. Estado del perfil y roles activos en paralelo.
  const [
    { data: profile, error: profileError },
    { data: userRoles, error: rolesError },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("name, status, must_change_password")
      .eq("id", auth.user.id)
      .maybeSingle(),
    supabase
      .from("user_roles")
      .select("roles(code, is_active)")
      .eq("user_id", auth.user.id),
  ]);

  if (profileError) return failAfterSignIn("INTERNAL_ERROR");
  if (
    !profile ||
    (profile.status !== "active" &&
      !(profile.status === "pending" && profile.must_change_password))
  ) {
    return failAfterSignIn("FORBIDDEN");
  }

  if (rolesError) return failAfterSignIn("INTERNAL_ERROR");

  const activeCodes = (userRoles ?? []).flatMap(({ roles }) =>
    roles && roles.is_active ? [roles.code] : [],
  );

  const role = ROLE_PRIORITY.find((code) => activeCodes.includes(code));
  if (!role) return failAfterSignIn("FORBIDDEN");

  if (profile.must_change_password) {
    return {
      ok: true,
      data: {
        redirectTo: "/cambiar-contrasena",
        welcomeName: profile.name,
      },
    };
  }

  return {
    ok: true,
    data: {
      redirectTo: ROLE_HOME[role],
      welcomeName: profile.name,
    },
  };
}
