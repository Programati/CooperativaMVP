import type { SupabaseClient } from "@supabase/supabase-js";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import type { ActionResult } from "@/core/types/action-result";
import type { Database } from "@/core/types/database.types";
import type { UpdateInvoicePaymentStatusData } from "@/core/types/invoices/adminInvoice.types";

type SessionClient = SupabaseClient<Database>;

function errorResult(
  code: "FORBIDDEN" | "INTERNAL_ERROR" | "NOT_FOUND",
): ActionResult<UpdateInvoicePaymentStatusData> {
  return { ok: false, error: { code, message: ERROR_MESSAGES[code] } };
}

export async function updateInvoicePaymentStatus(
  invoiceId: string,
  isPaid: boolean,
  supabase: SessionClient,
): Promise<ActionResult<UpdateInvoicePaymentStatusData>> {
  const { data: invoice, error } = await supabase
    .from("invoices")
    .update({ is_paid: isPaid })
    .eq("id", invoiceId)
    .select("id, is_paid")
    .maybeSingle();

  if (error) {
    if (error.code === "42501") return errorResult("FORBIDDEN");
    console.error("updateInvoicePaymentStatus: invoice update failed", {
      errorCode: error.code,
      invoiceId,
    });
    return errorResult("INTERNAL_ERROR");
  }

  if (!invoice) return errorResult("NOT_FOUND");

  return {
    ok: true,
    data: { invoiceId: invoice.id, isPaid: invoice.is_paid },
    message: "Estado de factura actualizado",
  };
}
