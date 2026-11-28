import type { ErrorCode } from "@/core/types/action-result";
import type { ChangeUserStatusInput } from "@/core/schemas/users/changeUserStatus.schema";
import type { ChangeUserStatusData } from "@/core/types/users/changeUserStatus.types";
import { createClient } from "@/lib/supabase/server";

type ChangeUserStatusErrorCode = Extract<
  ErrorCode,
  "CONFLICT" | "FORBIDDEN" | "INTERNAL_ERROR" | "NOT_FOUND"
>;

export type ChangeUserStatusResult =
  | { ok: true; data: ChangeUserStatusData; message: string }
  | { ok: false; code: ChangeUserStatusErrorCode; message?: string };

const SERVICE_ERROR_MESSAGES: Record<ChangeUserStatusErrorCode, string> = {
  CONFLICT: "No se pudo cambiar el estado de la cuenta.",
  FORBIDDEN: "No tienes permiso para realizar esta acción",
  INTERNAL_ERROR: "Error inesperado. Inténtalo de nuevo",
  NOT_FOUND: "No se encontró el usuario solicitado",
};

function mapDatabaseError(code?: string): ChangeUserStatusErrorCode {
  if (code === "42501") return "FORBIDDEN";
  if (code === "P0002") return "NOT_FOUND";
  if (code === "23505" || code === "23514") return "CONFLICT";
  return "INTERNAL_ERROR";
}

export async function changeUserStatus(
  input: ChangeUserStatusInput,
): Promise<ChangeUserStatusResult> {
  try {
    const supabase = await createClient();
    const { data: status, error } = await supabase.rpc("change_user_status", {
      p_user_id: input.userId,
      p_status: input.status,
    });

    if (error) {
      const code = mapDatabaseError(error.code);
      return {
        ok: false,
        code,
        message:
          code === "CONFLICT" && error.message
            ? error.message
            : SERVICE_ERROR_MESSAGES[code],
      };
    }

    if (status !== input.status) {
      console.error("changeUserStatus: RPC returned an unexpected status");
      return {
        ok: false,
        code: "INTERNAL_ERROR",
        message: SERVICE_ERROR_MESSAGES.INTERNAL_ERROR,
      };
    }

    return {
      ok: true,
      data: { userId: input.userId, status: input.status },
      message: input.status === "inactive" ? "Cuenta dada de baja" : "Cuenta dada de alta",
    };
  } catch (error) {
    console.error("changeUserStatus failed unexpectedly", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      message: SERVICE_ERROR_MESSAGES.INTERNAL_ERROR,
    };
  }
}
