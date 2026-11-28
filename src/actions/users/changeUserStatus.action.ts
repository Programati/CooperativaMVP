"use server";

import { revalidatePath } from "next/cache";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import { toFieldErrors } from "@/core/errors/zod-field-errors";
import { changeUserStatusSchema } from "@/core/schemas/users/changeUserStatus.schema";
import { changeUserStatus } from "@/core/services/users/changeUserStatus.service";
import type { ActionResult } from "@/core/types/action-result";
import type { ChangeUserStatusData } from "@/core/types/users/changeUserStatus.types";
import { createClient } from "@/lib/supabase/server";

export async function changeUserStatusAction(
  input: unknown,
): Promise<ActionResult<ChangeUserStatusData>> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (!user) {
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

    const parsed = changeUserStatusSchema.safeParse(input);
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

    const result = await changeUserStatus(parsed.data);
    if (!result.ok) {
      return {
        ok: false,
        error: {
          code: result.code,
          message: result.message ?? ERROR_MESSAGES[result.code],
        },
      };
    }

    revalidatePath("/admin/users");
    return {
      ok: true,
      data: result.data,
      message: result.message,
    };
  } catch (error) {
    console.error("changeUserStatusAction failed unexpectedly", {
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
