"use server";

import { revalidatePath } from "next/cache";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import { toFieldErrors } from "@/core/errors/zod-field-errors";
import { reissueTemporaryPasswordSchema } from "@/core/schemas/users/reissueTemporaryPassword.schema";
import { reissueTemporaryPassword } from "@/core/services/users/reissueTemporaryPassword.service";
import type { ActionResult } from "@/core/types/action-result";
import type { ReissueTemporaryPasswordData } from "@/core/types/users/reissueTemporaryPassword.types";
import { createClient } from "@/lib/supabase/server";

export async function reissueTemporaryPasswordAction(
  input: unknown,
): Promise<ActionResult<ReissueTemporaryPasswordData>> {
  try {
    const supabase = await createClient();
    const { data: auth, error: authError } = await supabase.auth.getUser();

    if (!auth.user) {
      return {
        ok: false,
        error: {
          code: "UNAUTHORIZED",
          message: ERROR_MESSAGES.UNAUTHORIZED,
        },
      };
    }

    if (authError) {
      return {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: ERROR_MESSAGES.INTERNAL_ERROR,
        },
      };
    }

    const { data: canManageUsers, error: permissionError } =
      await supabase.rpc("has_permission", { p_code: "users.manage" });

    if (permissionError) {
      return {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: ERROR_MESSAGES.INTERNAL_ERROR,
        },
      };
    }

    if (!canManageUsers) {
      return {
        ok: false,
        error: {
          code: "FORBIDDEN",
          message: ERROR_MESSAGES.FORBIDDEN,
        },
      };
    }

    const parsed = reissueTemporaryPasswordSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          message: ERROR_MESSAGES.VALIDATION_ERROR,
          fieldErrors: toFieldErrors(parsed.error),
        },
      };
    }

    const result = await reissueTemporaryPassword(
      parsed.data.userId,
      auth.user.id,
      supabase,
    );

    if (!result.ok) {
      return {
        ok: false,
        error: {
          code: result.code,
          message: ERROR_MESSAGES[result.code],
        },
      };
    }

    revalidatePath("/admin/users");
    return {
      ok: true,
      data: result.data,
      message: "Contraseña temporal emitida",
    };
  } catch (error) {
    console.error("reissueTemporaryPasswordAction failed unexpectedly", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });

    return {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: ERROR_MESSAGES.INTERNAL_ERROR,
      },
    };
  }
}
