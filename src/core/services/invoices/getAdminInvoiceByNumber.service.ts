import type { SupabaseClient } from "@supabase/supabase-js";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import type { ActionResult } from "@/core/types/action-result";
import type { AdminInvoiceDetails } from "@/core/types/invoices/adminInvoice.types";
import type { Database } from "@/core/types/database.types";

type SessionClient = SupabaseClient<Database>;

function errorResult(
  code: "INTERNAL_ERROR" | "NOT_FOUND",
): ActionResult<AdminInvoiceDetails> {
  return { ok: false, error: { code, message: ERROR_MESSAGES[code] } };
}

export async function getAdminInvoiceByNumber(
  invoiceNumber: string,
  supabase: SessionClient,
): Promise<ActionResult<AdminInvoiceDetails>> {
  const { data: invoice, error: invoiceError } = await supabase
    .from("invoices")
    .select("id, invoice_number, member_id, period, amount, is_paid")
    .eq("invoice_number", invoiceNumber)
    .maybeSingle();

  if (invoiceError) {
    console.error("getAdminInvoiceByNumber: invoice lookup failed", {
      errorCode: invoiceError.code,
    });
    return errorResult("INTERNAL_ERROR");
  }

  if (!invoice) return errorResult("NOT_FOUND");

  const { data: member, error: memberError } = await supabase
    .from("members")
    .select("member_number, document_number")
    .eq("id", invoice.member_id)
    .maybeSingle();

  if (memberError) {
    console.error("getAdminInvoiceByNumber: member lookup failed", {
      errorCode: memberError.code,
      invoiceId: invoice.id,
    });
    return errorResult("INTERNAL_ERROR");
  }

  if (!member) {
    console.error("getAdminInvoiceByNumber: invoice member is missing", {
      invoiceId: invoice.id,
    });
    return errorResult("INTERNAL_ERROR");
  }

  return {
    ok: true,
    data: {
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoice_number,
      memberNumber: member.member_number,
      documentNumber: member.document_number,
      period: invoice.period,
      amount: invoice.amount,
      isPaid: invoice.is_paid,
    },
    message: "Factura consultada",
  };
}
