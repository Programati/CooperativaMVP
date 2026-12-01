import type { SupabaseClient } from "@supabase/supabase-js";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import type { ActionResult } from "@/core/types/action-result";
import type { Database } from "@/core/types/database.types";
import type { MemberInvoicesData } from "@/core/types/member/memberInvoices.types";

export async function getMemberInvoices(
  supabase: SupabaseClient<Database>,
  profileId: string,
): Promise<ActionResult<MemberInvoicesData>> {
  const { data: member, error: memberError } = await supabase
    .from("members")
    .select("id")
    .eq("profile_id", profileId)
    .maybeSingle();

  if (memberError) {
    console.error("getMemberInvoices: membership query failed", {
      errorCode: memberError.code,
    });
    return {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: ERROR_MESSAGES.INTERNAL_ERROR,
      },
    };
  }

  if (!member) {
    return {
      ok: true,
      data: { hasMembership: false, invoices: [] },
      message: "No se encontró una membresía",
    };
  }

  const { data: invoices, error: invoicesError } = await supabase
    .from("invoices")
    .select("id, invoice_number, period, amount, is_paid")
    .eq("member_id", member.id)
    .order("period", { ascending: false });

  if (invoicesError) {
    console.error("getMemberInvoices: invoice query failed", {
      errorCode: invoicesError.code,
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
    data: { hasMembership: true, invoices },
    message: "Facturas consultadas",
  };
}
