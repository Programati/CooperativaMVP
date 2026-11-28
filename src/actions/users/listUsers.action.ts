"use server";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import { toFieldErrors } from "@/core/errors/zod-field-errors";
import { listUsersSchema } from "@/core/schemas/users/listUsers.schema";
import { listUsers } from "@/core/services/users/listUsers.service";
import type { ActionResult } from "@/core/types/action-result";
import type { UserListItem } from "@/core/types/users/listUsers.types";
import { createClient } from "@/lib/supabase/server";

export async function listUsersAction(
  input: unknown,
): Promise<ActionResult<UserListItem[]>> {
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

    const parsed = listUsersSchema.safeParse(input);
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

    const result = await listUsers(parsed.data);
    if (!result.ok) {
      return {
        ok: false,
        error: {
          code: result.code,
          message: ERROR_MESSAGES[result.code],
        },
      };
    }

    return {
      ok: true,
      data: result.data,
      message: "Usuarios consultados",
    };
  } catch (error) {
    console.error("listUsersAction failed unexpectedly", {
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
