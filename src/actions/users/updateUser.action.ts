"use server";

import { revalidatePath } from "next/cache";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import { toFieldErrors } from "@/core/errors/zod-field-errors";
import { updateUserSchema } from "@/core/schemas/users/updateUser.schema";
import {
  updateUser,
  type UpdateUserData,
} from "@/core/services/users/updateUser.service";
import type { ActionResult } from "@/core/types/action-result";
import { createClient } from "@/lib/supabase/server";

export async function updateUserAction(
  input: unknown,
): Promise<ActionResult<UpdateUserData>> {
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

    const { data: permissions, error: permissionError } = await supabase.rpc(
      "has_permissions",
      { p_codes: ["users.manage", "members.manage"] },
    );

    if (permissionError) {
      return {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: ERROR_MESSAGES.INTERNAL_ERROR,
        },
      };
    }

    const canManageUsers = permissions?.includes("users.manage") ?? false;
    if (!canManageUsers) {
      return {
        ok: false,
        error: {
          code: "FORBIDDEN",
          message: ERROR_MESSAGES.FORBIDDEN,
        },
      };
    }

    const parsed = updateUserSchema.safeParse(input);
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

    const canManageMembers = permissions?.includes("members.manage") ?? false;

    const result = await updateUser(
      supabase,
      parsed.data,
      canManageMembers,
    );
    if (!result.ok) {
      return result;
    }

    revalidatePath("/admin/users");
    revalidatePath(`/admin/users/${parsed.data.userId}`);
    return result;
  } catch (error) {
    console.error("updateUserAction failed unexpectedly", {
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
