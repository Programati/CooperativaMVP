import type { CreateUserParsedInput } from "@/core/schemas/users/createUser.schema";
import type { CreateUserErrorCode } from "./createUser.types";
import { createClient } from "@/lib/supabase/server";

type SessionClient = Awaited<ReturnType<typeof createClient>>;

export async function validateRole(
  input: CreateUserParsedInput,
  supabase: SessionClient,
): Promise<{ ok: true; roleId: string } | { ok: false; code: CreateUserErrorCode; message?: string }> {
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

  return { ok: true, roleId: role.id };
}