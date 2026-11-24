"use server";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import { signOut } from "@/core/services/auth/signOut.service";
import type { ActionResult } from "@/core/types/action-result";

export async function signOutAction(): Promise<ActionResult<null>> {
  try {
    const result = await signOut();

    if (!result.ok) {
      return {
        ok: false,
        error: {
          code: result.code,
          message: ERROR_MESSAGES[result.code],
        },
      };
    }

    return { ok: true, data: null, message: "Sesión cerrada" };
  } catch {
    return {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: ERROR_MESSAGES.INTERNAL_ERROR,
      },
    };
  }
}
