import type { SupabaseClient } from "@supabase/supabase-js";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import type { ActionResult } from "@/core/types/action-result";
import type { Database } from "@/core/types/database.types";
import type { DeleteInvoiceData } from "@/core/types/invoices/adminInvoice.types";

type SessionClient = SupabaseClient<Database>;

function errorResult(
  code: "FORBIDDEN" | "INTERNAL_ERROR" | "NOT_FOUND",
): ActionResult<DeleteInvoiceData> {
  return { ok: false, error: { code, message: ERROR_MESSAGES[code] } };
}

function successResult(invoiceId: string): ActionResult<DeleteInvoiceData> {
  return {
    ok: true,
    data: { invoiceId },
    message: "Factura eliminada",
  };
}

async function restoreInvoiceFile(
  supabase: SessionClient,
  filePath: string,
  backup: Blob,
  invoiceId: string,
): Promise<boolean> {
  try {
    const { error } = await supabase.storage
      .from("invoices")
      .upload(filePath, new Uint8Array(await backup.arrayBuffer()), {
        contentType: "application/pdf",
        upsert: true,
      });

    if (error) {
      console.error("deleteInvoice: storage compensation failed", {
        errorName: error.name,
        invoiceId,
      });
      return false;
    }

    return true;
  } catch (error) {
    console.error("deleteInvoice: storage compensation threw", {
      errorName: error instanceof Error ? error.name : "UnknownError",
      invoiceId,
    });
    return false;
  }
}

export async function deleteInvoice(
  invoiceId: string,
  supabase: SessionClient,
): Promise<ActionResult<DeleteInvoiceData>> {
  const { data: invoice, error: invoiceLookupError } = await supabase
    .from("invoices")
    .select("id, file_path")
    .eq("id", invoiceId)
    .maybeSingle();

  if (invoiceLookupError) {
    console.error("deleteInvoice: invoice lookup failed", {
      errorCode: invoiceLookupError.code,
      invoiceId,
    });
    return errorResult("INTERNAL_ERROR");
  }

  if (!invoice) return errorResult("NOT_FOUND");

  let backup: Blob;
  try {
    const { data, error } = await supabase.storage
      .from("invoices")
      .download(invoice.file_path);

    if (error || !data) {
      console.error("deleteInvoice: PDF backup download failed", {
        errorName: error?.name ?? "UnknownError",
        invoiceId,
      });
      return errorResult("INTERNAL_ERROR");
    }

    backup = data;
  } catch (error) {
    console.error("deleteInvoice: PDF backup download threw", {
      errorName: error instanceof Error ? error.name : "UnknownError",
      invoiceId,
    });
    return errorResult("INTERNAL_ERROR");
  }

  try {
    const { error } = await supabase.storage
      .from("invoices")
      .remove([invoice.file_path]);

    if (error) {
      await restoreInvoiceFile(supabase, invoice.file_path, backup, invoice.id);
      console.error("deleteInvoice: PDF removal failed", {
        errorName: error.name,
        invoiceId,
      });
      return errorResult("INTERNAL_ERROR");
    }
  } catch (error) {
    await restoreInvoiceFile(supabase, invoice.file_path, backup, invoice.id);
    console.error("deleteInvoice: PDF removal threw", {
      errorName: error instanceof Error ? error.name : "UnknownError",
      invoiceId,
    });
    return errorResult("INTERNAL_ERROR");
  }

  try {
    const { data: deletedInvoice, error: deleteError } = await supabase
      .from("invoices")
      .delete()
      .eq("id", invoice.id)
      .select("id")
      .maybeSingle();

    if (deleteError) {
      const restored = await restoreInvoiceFile(
        supabase,
        invoice.file_path,
        backup,
        invoice.id,
      );
      console.error("deleteInvoice: invoice deletion failed", {
        errorCode: deleteError.code,
        invoiceId,
      });
      if (!restored) return errorResult("INTERNAL_ERROR");
      return errorResult(
        deleteError.code === "42501" ? "FORBIDDEN" : "INTERNAL_ERROR",
      );
    }

    if (!deletedInvoice) {
      const { data: currentInvoice, error: stateError } = await supabase
        .from("invoices")
        .select("id")
        .eq("id", invoice.id)
        .maybeSingle();

      if (stateError) {
        await restoreInvoiceFile(
          supabase,
          invoice.file_path,
          backup,
          invoice.id,
        );
        console.error("deleteInvoice: deletion state lookup failed", {
          errorCode: stateError.code,
          invoiceId,
        });
        return errorResult("INTERNAL_ERROR");
      }

      if (currentInvoice) {
        const restored = await restoreInvoiceFile(
          supabase,
          invoice.file_path,
          backup,
          invoice.id,
        );
        if (!restored) return errorResult("INTERNAL_ERROR");
        return errorResult("FORBIDDEN");
      }
    }
  } catch (error) {
    try {
      const { data: currentInvoice, error: stateError } = await supabase
        .from("invoices")
        .select("id")
        .eq("id", invoice.id)
        .maybeSingle();

      if (!stateError && !currentInvoice) {
        return successResult(invoice.id);
      }

      if (stateError) {
        console.error("deleteInvoice: thrown deletion state lookup failed", {
          errorCode: stateError.code,
          invoiceId,
        });
      } else {
        console.error("deleteInvoice: invoice remains after thrown deletion", {
          invoiceId,
        });
      }
    } catch (stateError) {
      console.error("deleteInvoice: thrown deletion state lookup threw", {
        errorName:
          stateError instanceof Error ? stateError.name : "UnknownError",
        invoiceId,
      });
    }

    await restoreInvoiceFile(supabase, invoice.file_path, backup, invoice.id);
    console.error("deleteInvoice: invoice deletion threw", {
      errorName: error instanceof Error ? error.name : "UnknownError",
      invoiceId,
    });
    return errorResult("INTERNAL_ERROR");
  }

  return successResult(invoice.id);
}
