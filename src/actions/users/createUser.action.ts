"use server";

import { revalidatePath } from "next/cache";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import { toFieldErrors } from "@/core/errors/zod-field-errors";
import { createUserSchema, type CreateUserInput } from "@/core/schemas/users/createUser.schema";
import { createUser } from "@/core/services/users/createUser.service";
import type { ActionResult } from "@/core/types/action-result";
import type { CreateUserData } from "@/core/types/users/createUser.types";
import { createClient } from "@/lib/supabase/server";

export async function createUserAction(
  input: CreateUserInput,
): Promise<ActionResult<CreateUserData>> {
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

    const { data: canManageUsers, error: usersPermissionError } =
      await supabase.rpc("has_permission", { p_code: "users.manage" });

    if (usersPermissionError) {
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

    const parsed = createUserSchema.safeParse(input);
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

    const rolePermission =
      parsed.data.role === "admin" ? "roles.manage" : "members.manage";
    const { data: canManageRole, error: rolePermissionError } =
      await supabase.rpc("has_permission", { p_code: rolePermission });

    if (rolePermissionError) {
      return {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: ERROR_MESSAGES.INTERNAL_ERROR,
        },
      };
    }

    if (!canManageRole) {
      return {
        ok: false,
        error: {
          code: "FORBIDDEN",
          message: ERROR_MESSAGES.FORBIDDEN,
        },
      };
    }

    const result = await createUser(parsed.data, supabase);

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
      message: "Usuario creado",
    };
  } catch (error) {
    console.error("createUserAction failed unexpectedly", {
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
