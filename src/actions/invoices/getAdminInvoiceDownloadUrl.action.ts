"use server";

import { z } from "zod";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import { getInvoiceManagerClient } from "@/core/services/invoices/getInvoiceManagerClient.service";
import type { ActionResult } from "@/core/types/action-result";
import type { AdminInvoiceDownloadData } from "@/core/types/invoices/adminInvoice.types";

const invoiceIdSchema = z.string().uuid();

function errorResult(
  code: "INTERNAL_ERROR" | "NOT_FOUND",
): ActionResult<AdminInvoiceDownloadData> {
  return { ok: false, error: { code, message: ERROR_MESSAGES[code] } };
}

export async function getAdminInvoiceDownloadUrlAction(
  invoiceId: string,
): Promise<ActionResult<AdminInvoiceDownloadData>> {
  try {
    const access = await getInvoiceManagerClient();
    if (!access.ok) return access;

    const parsedInvoiceId = invoiceIdSchema.safeParse(invoiceId);
    if (!parsedInvoiceId.success) {
      return {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          message: ERROR_MESSAGES.VALIDATION_ERROR,
        },
      };
    }

    const { data: invoice, error: invoiceError } = await access.data
      .from("invoices")
      .select("file_path")
      .eq("id", parsedInvoiceId.data)
      .maybeSingle();

    if (invoiceError) {
      console.error("getAdminInvoiceDownloadUrlAction invoice lookup failed", {
        errorCode: invoiceError.code,
      });
      return errorResult("INTERNAL_ERROR");
    }
    if (!invoice) return errorResult("NOT_FOUND");

    const { data: signedFile, error: signedUrlError } = await access.data.storage
      .from("invoices")
      .createSignedUrl(invoice.file_path, 60, { download: true });

    if (signedUrlError || !signedFile?.signedUrl) {
      console.error("getAdminInvoiceDownloadUrlAction signed URL failed", {
        errorName: signedUrlError?.name ?? "UnknownError",
      });
      return errorResult("INTERNAL_ERROR");
    }

    return {
      ok: true,
      data: { url: signedFile.signedUrl },
      message: "Enlace de descarga generado",
    };
  } catch (error) {
    console.error("getAdminInvoiceDownloadUrlAction failed unexpectedly", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return errorResult("INTERNAL_ERROR");
  }
}
