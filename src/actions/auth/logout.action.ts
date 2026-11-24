"use server";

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
          message: "Error inesperado. Inténtalo de nuevo",
        },
      };
    }

    return { ok: true, data: null, message: "Sesión cerrada" };
  } catch {
    return {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Error inesperado. Inténtalo de nuevo",
      },
    };
  }
}
