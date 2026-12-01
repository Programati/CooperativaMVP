"use server";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import { getMemberInvoices } from "@/core/services/member/getMemberInvoices.service";
import { getCurrentUser } from "@/core/services/auth/getCurrentUser.service";
import type { ActionResult } from "@/core/types/action-result";
import type { MemberInvoicesData } from "@/core/types/member/memberInvoices.types";
import { createClient } from "@/lib/supabase/server";

export async function getMemberInvoicesAction(): Promise<
  ActionResult<MemberInvoicesData>
> {
  try {
    const userResult = await getCurrentUser();
    if (!userResult.ok) {
      return {
        ok: false,
        error: {
          code: userResult.code,
          message: ERROR_MESSAGES[userResult.code],
        },
      };
    }

    if (
      userResult.data.mustChangePassword ||
      userResult.data.role !== "member"
    ) {
      return {
        ok: false,
        error: {
          code: "FORBIDDEN",
          message: ERROR_MESSAGES.FORBIDDEN,
        },
      };
    }

    const supabase = await createClient();
    return await getMemberInvoices(supabase, userResult.data.id);
  } catch (error) {
    console.error("getMemberInvoicesAction failed unexpectedly", {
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
