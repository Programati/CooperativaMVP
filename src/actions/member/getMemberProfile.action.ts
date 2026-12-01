"use server";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import { getCurrentUser } from "@/core/services/auth/getCurrentUser.service";
import { getMemberProfile } from "@/core/services/member/getMemberProfile.service";
import type { ActionResult } from "@/core/types/action-result";
import type { MemberProfileData } from "@/core/types/member/memberProfile.types";
import { createClient } from "@/lib/supabase/server";

export async function getMemberProfileAction(): Promise<
  ActionResult<MemberProfileData>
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
    return await getMemberProfile(supabase, userResult.data);
  } catch (error) {
    console.error("getMemberProfileAction failed unexpectedly", {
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
