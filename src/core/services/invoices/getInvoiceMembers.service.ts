import type { SupabaseClient } from "@supabase/supabase-js";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import type { ActionResult } from "@/core/types/action-result";
import type { Database } from "@/core/types/database.types";
import type { InvoiceMemberOption } from "@/core/types/invoices/invoiceMemberOption.types";

export async function getInvoiceMembers(
  supabase: SupabaseClient<Database>,
): Promise<ActionResult<InvoiceMemberOption[]>> {
  const { data: members, error } = await supabase
    .from("members")
    .select("id, member_number, is_active")
    .order("member_number", { ascending: true });

  if (error) {
    console.error("getInvoiceMembers: member query failed", {
      errorCode: error.code,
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
    data: members,
    message: "Socios consultados",
  };
}
