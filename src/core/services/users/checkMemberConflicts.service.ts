import type { CreateUserParsedInput } from "@/core/schemas/users/createUser.schema";
import type { CreateUserErrorCode } from "./createUser.types";
import { createClient } from "@/lib/supabase/server";

type SessionClient = Awaited<ReturnType<typeof createClient>>;

export async function checkMemberConflicts(
  input: CreateUserParsedInput,
  supabase: SessionClient,
): Promise<{ ok: true } | { ok: false; code: CreateUserErrorCode; message: string }> {
  if (input.role !== "member") {
    return { ok: true };
  }

  const { data: memberNumber, error: memberNumberError } = await supabase
    .from("members")
    .select("id")
    .eq("member_number", input.member.memberNumber)
    .maybeSingle();

  if (memberNumberError) {
    return { ok: false, code: "INTERNAL_ERROR", message: "Error verificando número de socio" };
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
    return { ok: false, code: "INTERNAL_ERROR", message: "Error verificando documento" };
  }

  if (documentNumber) {
    return {
      ok: false,
      code: "CONFLICT",
      message: "El documento ya está registrado.",
    };
  }

  return { ok: true };
}