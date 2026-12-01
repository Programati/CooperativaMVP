import type { SupabaseClient } from "@supabase/supabase-js";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import type { ActionResult } from "@/core/types/action-result";
import type { CurrentUser } from "@/core/types/auth/currentUser.types";
import type { Database } from "@/core/types/database.types";
import type { MemberProfileData } from "@/core/types/member/memberProfile.types";

export async function getMemberProfile(
  supabase: SupabaseClient<Database>,
  user: CurrentUser,
): Promise<ActionResult<MemberProfileData>> {
  const [
    { data: profile, error: profileError },
    { data: member, error: memberError },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("phone")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("members")
      .select("member_number, document_number, is_active")
      .eq("profile_id", user.id)
      .maybeSingle(),
  ]);

  if (profileError || memberError) {
    console.error("getMemberProfile: profile query failed", {
      profileErrorCode: profileError?.code,
      memberErrorCode: memberError?.code,
    });
    return {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: ERROR_MESSAGES.INTERNAL_ERROR,
      },
    };
  }

  return {
    ok: true,
    data: {
      name: user.name,
      lastName: user.lastName,
      email: user.email,
      phone: profile?.phone ?? null,
      member: member
        ? {
            memberNumber: member.member_number,
            documentNumber: member.document_number,
            isActive: member.is_active,
          }
        : null,
    },
    message: "Perfil consultado",
  };
}
