"use server";

import { z } from "zod";

import {
  signInSchema,
  type SignInInput,
} from "@/core/schemas/auth/auth.schema";
import { signIn } from "@/core/services/auth/signIn.service";
import type { ActionResult, FieldErrors } from "@/core/types/action-result";
import type { SignInData } from "@/core/types/auth/signIn.types";

const ERROR_MESSAGES = {
  UNAUTHORIZED: "Correo o contraseña incorrectos",
  FORBIDDEN: "Tu cuenta no tiene acceso. Contacta al administrador",
  INTERNAL_ERROR: "Error inesperado. Inténtalo de nuevo",
} as const;

export async function signInAction(
  input: SignInInput,
): Promise<ActionResult<SignInData>> {
  // Se revalida en el servidor aunque el cliente ya validó.
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Datos inválidos",
        fieldErrors: z.flattenError(parsed.error).fieldErrors as FieldErrors,
      },
    };
  }

  try {
    const result = await signIn(parsed.data);

    if (!result.ok) {
      return {
        ok: false,
        error: { code: result.code, message: ERROR_MESSAGES[result.code] },
      };
    }

    return { ok: true, data: result.data, message: "Sesión iniciada" };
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
