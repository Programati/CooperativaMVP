import type { SupabaseClient } from "@supabase/supabase-js";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import type { CreateInvoiceParsedInput } from "@/core/schemas/invoices/createInvoice.schema";
import type { ActionResult } from "@/core/types/action-result";
import type { Database } from "@/core/types/database.types";
import type { CreateInvoiceData } from "@/core/types/invoices/createInvoice.types";

type SessionClient = SupabaseClient<Database>;

type InvoiceRow = {
  id: string;
  member_id: string;
  invoice_number: string;
  period: string;
  amount: number | null;
  is_paid: boolean;
};

function success(invoice: InvoiceRow): ActionResult<CreateInvoiceData> {
  if (invoice.amount === null) {
    console.error("createInvoice: persisted invoice is missing its amount", {
      invoiceId: invoice.id,
    });
    return errorResult("INTERNAL_ERROR");
  }

  return {
    ok: true,
    data: {
      invoiceId: invoice.id,
      memberId: invoice.member_id,
      invoiceNumber: invoice.invoice_number,
      amount: invoice.amount,
      isPaid: invoice.is_paid,
      period: invoice.period,
    },
    message: "Factura registrada",
  };
}

async function removeUploadedFile(
  supabase: SessionClient,
  filePath: string,
): Promise<boolean> {
  try {
    const { error } = await supabase.storage
      .from("invoices")
      .remove([filePath]);

    if (error) {
      console.error("createInvoice: storage compensation failed", {
        filePath,
        errorName: error.name,
      });
      return false;
    }

    return true;
  } catch (error) {
    console.error("createInvoice: storage compensation threw", {
      filePath,
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return false;
  }
}

async function getPersistedInvoice(
  supabase: SessionClient,
  filePath: string,
): Promise<
  | { kind: "found"; invoice: InvoiceRow }
  | { kind: "not-found" }
  | { kind: "unknown" }
> {
  try {
    const { data, error } = await supabase
      .from("invoices")
      .select("id, member_id, invoice_number, period, amount, is_paid")
      .eq("file_path", filePath)
      .maybeSingle();

    if (error) {
      console.error("createInvoice: persistence reconciliation failed", {
        filePath,
        errorCode: error.code,
      });
      return { kind: "unknown" };
    }

    return data ? { kind: "found", invoice: data } : { kind: "not-found" };
  } catch (error) {
    console.error("createInvoice: persistence reconciliation threw", {
      filePath,
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return { kind: "unknown" };
  }
}

function errorResult(
  code: "CONFLICT" | "FORBIDDEN" | "INTERNAL_ERROR" | "NOT_FOUND",
  message = ERROR_MESSAGES[code],
): ActionResult<CreateInvoiceData> {
  return { ok: false, error: { code, message } };
}

export async function createInvoice(
  input: CreateInvoiceParsedInput,
  supabase: SessionClient,
): Promise<ActionResult<CreateInvoiceData>> {
  const { data: member, error: memberError } = await supabase
    .from("members")
    .select("id")
    .eq("id", input.memberId)
    .maybeSingle();

  if (memberError) {
    console.error("createInvoice: member lookup failed", {
      errorCode: memberError.code,
    });
    return errorResult("INTERNAL_ERROR");
  }

  if (!member) return errorResult("NOT_FOUND");

  const filePath = `${member.id}/${crypto.randomUUID()}.pdf`;
  let uploadResult;

  try {
    uploadResult = await supabase.storage
      .from("invoices")
      .upload(filePath, input.file, {
        contentType: "application/pdf",
        upsert: false,
      });
  } catch (error) {
    const removed = await removeUploadedFile(supabase, filePath);
    console.error("createInvoice: storage upload threw", {
      filePath,
      errorName: error instanceof Error ? error.name : "UnknownError",
      cleanupSucceeded: removed,
    });
    return errorResult("INTERNAL_ERROR");
  }

  if (uploadResult.error) {
    console.error("createInvoice: storage upload failed", {
      errorName: uploadResult.error.name,
      statusCode: uploadResult.error.statusCode,
    });
    return errorResult("INTERNAL_ERROR");
  }

  try {
    const { data: invoice, error: insertError } = await supabase
      .from("invoices")
      .insert({
        member_id: member.id,
        invoice_number: input.invoiceNumber,
        amount: input.amount,
        is_paid: input.isPaid,
        period: input.period,
        file_path: filePath,
      })
      .select("id, member_id, invoice_number, period, amount, is_paid")
      .single();

    if (insertError) {
      const removed = await removeUploadedFile(supabase, filePath);
      if (!removed) return errorResult("INTERNAL_ERROR");

      if (insertError.code === "23505") {
        return errorResult(
          "CONFLICT",
          "Ya existe una factura con ese número o para ese socio y período.",
        );
      }
      if (insertError.code === "42501") return errorResult("FORBIDDEN");
      if (insertError.code === "23503") return errorResult("NOT_FOUND");

      console.error("createInvoice: invoice insert failed", {
        errorCode: insertError.code,
      });
      return errorResult("INTERNAL_ERROR");
    }

    return success(invoice);
  } catch (error) {
    const persisted = await getPersistedInvoice(supabase, filePath);

    if (persisted.kind === "found") return success(persisted.invoice);
    if (persisted.kind === "unknown") return errorResult("INTERNAL_ERROR");

    const removed = await removeUploadedFile(supabase, filePath);
    console.error("createInvoice: invoice insert threw", {
      filePath,
      errorName: error instanceof Error ? error.name : "UnknownError",
      cleanupSucceeded: removed,
    });
    return errorResult("INTERNAL_ERROR");
  }
}
