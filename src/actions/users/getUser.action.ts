"use server";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import { toFieldErrors } from "@/core/errors/zod-field-errors";
import { getUserSchema } from "@/core/schemas/users/getUser.schema";
import { getUser } from "@/core/services/users/getUser.service";
import type { ActionResult } from "@/core/types/action-result";
import type { UserDetail } from "@/core/types/users/getUser.types";
import { createClient } from "@/lib/supabase/server";

export async function getUserAction(
  input: unknown,
): Promise<ActionResult<UserDetail>> {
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

    const parsed = getUserSchema.safeParse(input);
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

    const { data: canReadMember, error: memberPermissionError } =
      await supabase.rpc("has_permission", { p_code: "members.manage" });

    if (memberPermissionError) {
      return {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: ERROR_MESSAGES.INTERNAL_ERROR,
        },
      };
    }

    return await getUser(
      supabase,
      parsed.data.userId,
      Boolean(canReadMember),
    );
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
