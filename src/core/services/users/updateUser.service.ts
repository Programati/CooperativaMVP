import type { SupabaseClient } from "@supabase/supabase-js";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import type { UpdateUserParsedInput } from "@/core/schemas/users/updateUser.schema";
import type { ActionResult } from "@/core/types/action-result";
import type { Database } from "@/core/types/database.types";
import { createAdminClient } from "@/lib/supabase/admin";

export type UpdateUserData = {
  id: string;
  email: string;
  name: string;
  lastName: string;
  phone: string | null;
  member?: {
    memberNumber: string;
    documentNumber: string;
  } | null;
};

/**
 * Actualiza los datos del perfil, correo en Auth y (opcionalmente) datos de socio.
 */
export async function updateUser(
  supabase: SupabaseClient<Database>,
  input: UpdateUserParsedInput,
  canManageMembers: boolean,
): Promise<ActionResult<UpdateUserData>> {
  const { data: currentProfile, error: currentProfileError } = await supabase
    .from("profiles")
    .select("email")
    .eq("id", input.userId)
    .maybeSingle();

  if (currentProfileError) {
    return {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: ERROR_MESSAGES.INTERNAL_ERROR,
      },
    };
  }

  if (!currentProfile) {
    return {
      ok: false,
      error: {
        code: "NOT_FOUND",
        message: "No se encontró el usuario solicitado",
      },
    };
  }

  let resolvedEmail = currentProfile.email;
  if (input.email !== currentProfile.email) {
    const adminClient = createAdminClient();
    const { data: authData, error: authUpdateError } =
      await adminClient.auth.admin.updateUserById(input.userId, {
        email: input.email,
        email_confirm: true,
      });

    if (authUpdateError) {
      const msg = authUpdateError.message.toLowerCase();
      if (
        msg.includes("already") ||
        msg.includes("duplicate") ||
        msg.includes("exists")
      ) {
        return {
          ok: false,
          error: {
            code: "CONFLICT",
            message:
              "Ya existe un usuario registrado con ese correo electrónico.",
            fieldErrors: {
              email: [
                "Ya existe un usuario registrado con ese correo electrónico.",
              ],
            },
          },
        };
      }

      return {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: ERROR_MESSAGES.INTERNAL_ERROR,
        },
      };
    }

    resolvedEmail = authData.user?.email ?? input.email;
  }

  const [
    { data: updatedProfile, error: profileError },
    memberResult,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .update({
        name: input.name,
        last_name: input.lastName,
        phone: input.phone,
      })
      .eq("id", input.userId)
      .select("id, name, last_name, phone")
      .maybeSingle(),
    input.member && canManageMembers
      ? supabase
          .from("members")
          .update({
            member_number: input.member.memberNumber,
            document_number: input.member.documentNumber,
          })
          .eq("profile_id", input.userId)
          .select("member_number, document_number")
          .maybeSingle()
      : Promise.resolve({ data: undefined, error: null }),
  ]);

  if (profileError) {
    return {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: ERROR_MESSAGES.INTERNAL_ERROR,
      },
    };
  }

  if (!updatedProfile) {
    return {
      ok: false,
      error: {
        code: "NOT_FOUND",
        message: "No se encontró el usuario solicitado",
      },
    };
  }

  let updatedMember: UpdateUserData["member"] = undefined;
  if (input.member && canManageMembers) {
    if (memberResult.error) {
      if (memberResult.error.code === "23505") {
        return {
          ok: false,
          error: {
            code: "CONFLICT",
            message: "El número de socio o documento ya está en uso.",
          },
        };
      }

      return {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: ERROR_MESSAGES.INTERNAL_ERROR,
        },
      };
    }

    updatedMember = memberResult.data
      ? {
          memberNumber: memberResult.data.member_number,
          documentNumber: memberResult.data.document_number,
        }
      : null;
  }

  return {
    ok: true,
    data: {
      id: updatedProfile.id,
      email: resolvedEmail,
      name: updatedProfile.name,
      lastName: updatedProfile.last_name,
      phone: updatedProfile.phone,
      ...(updatedMember !== undefined ? { member: updatedMember } : {}),
    },
    message: "Usuario actualizado correctamente.",
  };
}
