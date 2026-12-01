import type { SupabaseClient } from "@supabase/supabase-js";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import type { ActionResult } from "@/core/types/action-result";
import type { Database } from "@/core/types/database.types";
import type { InvoiceMemberSearchResult } from "@/core/types/invoices/searchInvoiceMembers.types";

export async function searchInvoiceMembers(
  search: string,
  supabase: SupabaseClient<Database>,
): Promise<ActionResult<InvoiceMemberSearchResult[]>> {
  const { data, error } = await supabase.rpc("search_invoice_members", {
    p_search: search,
  });

  if (error) {
    if (error.code === "PGRST301" || error.code === "28000") {
      return {
        ok: false,
        error: {
          code: "UNAUTHORIZED",
          message: ERROR_MESSAGES.UNAUTHORIZED,
        },
      };
    }

    if (error.code === "42501") {
      return {
        ok: false,
        error: {
          code: "FORBIDDEN",
          message: ERROR_MESSAGES.FORBIDDEN,
        },
      };
    }

    console.error("searchInvoiceMembers: search query failed", {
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
    data: data.map((member) => ({
      memberId: member.member_id,
      memberNumber: member.member_number,
      documentNumber: member.document_number,
      name: member.name,
      lastName: member.last_name,
      isActive: member.is_active,
    })),
    message: "Socios consultados",
  };
}
