import type { CreateUserParsedInput } from "@/core/schemas/users/createUser.schema";
import { createClient } from "@/lib/supabase/server";

type SessionClient = Awaited<ReturnType<typeof createClient>>;

type ProvisionParams =
  | { p_user_id: string; p_role: "admin" }
  | { p_user_id: string; p_role: "member"; p_member_number: string; p_document_number: string };

export async function provisionUser(
  userId: string,
  input: CreateUserParsedInput,
  supabase: SessionClient,
): Promise<{ ok: true } | { ok: false; rpcErrorCode?: string }> {
  const provisionParams: ProvisionParams =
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

  try {
    const { error } = await supabase.rpc("provision_user", provisionParams);
    if (!error) return { ok: true };
    return { ok: false, rpcErrorCode: error.code };
  } catch {
    // The request may fail after the database transaction committed.
    return { ok: false };
  }
}
