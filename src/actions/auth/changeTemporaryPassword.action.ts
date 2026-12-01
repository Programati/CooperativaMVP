"use server";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import { toFieldErrors } from "@/core/errors/zod-field-errors";
import { changeTemporaryPasswordSchema } from "@/core/schemas/auth/changeTemporaryPassword.schema";
import { changeTemporaryPassword } from "@/core/services/auth/changeTemporaryPassword.service";
import type { ActionResult } from "@/core/types/action-result";
import type { ChangeTemporaryPasswordData } from "@/core/types/auth/changeTemporaryPassword.types";
import { createClient } from "@/lib/supabase/server";

export async function changeTemporaryPasswordAction(
  input: unknown,
): Promise<ActionResult<ChangeTemporaryPasswordData>> {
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

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("status, must_change_password")
      .eq("id", auth.user.id)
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

    if (
      !profile ||
      (profile.status !== "active" && profile.status !== "pending") ||
      !profile.must_change_password
    ) {
      return {
        ok: false,
        error: {
          code: "FORBIDDEN",
          message: ERROR_MESSAGES.FORBIDDEN,
        },
      };
    }

    const parsed = changeTemporaryPasswordSchema.safeParse(input);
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

    const result = await changeTemporaryPassword(
      parsed.data,
      auth.user.id,
      supabase,
    );

    if (!result.ok) {
      return {
        ok: false,
        error: {
          code: result.code,
          message: ERROR_MESSAGES[result.code],
          ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
        },
      };
    }

    return {
      ok: true,
      data: result.data,
      message: "Contraseña actualizada",
    };
  } catch (error) {
    console.error("changeTemporaryPasswordAction failed unexpectedly", {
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
