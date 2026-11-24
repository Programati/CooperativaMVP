"use server";

import { z } from "zod";

import {
  signInSchema,
  type SignInInput,
} from "@/core/schemas/auth/auth.schema";
import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import { signIn } from "@/core/services/auth/signIn.service";
import type {
  ActionResult,
  ErrorCode,
  FieldErrors,
} from "@/core/types/action-result";
import type { SignInData } from "@/core/types/auth/signIn.types";

const SIGN_IN_ERROR_MESSAGES = {
  ...ERROR_MESSAGES,
  UNAUTHORIZED: "Correo o contraseña incorrectos",
  FORBIDDEN: "Tu cuenta no tiene acceso. Contacta al administrador",
} satisfies Record<ErrorCode, string>;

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
        message: ERROR_MESSAGES.VALIDATION_ERROR,
        fieldErrors: z.flattenError(parsed.error).fieldErrors as FieldErrors,
      },
    };
  }

  try {
    const result = await signIn(parsed.data);

    if (!result.ok) {
      return {
        ok: false,
        error: {
          code: result.code,
          message: SIGN_IN_ERROR_MESSAGES[result.code],
        },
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
