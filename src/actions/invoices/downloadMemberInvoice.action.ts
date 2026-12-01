"use server";

import { z } from "zod";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import type { ActionResult } from "@/core/types/action-result";
import { createClient } from "@/lib/supabase/server";

const invoiceIdSchema = z.string().uuid();

export async function downloadMemberInvoiceAction(
  invoiceId: string,
): Promise<ActionResult<{ url: string }>> {
  try {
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

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
      const isServerFailure =
        authError.name === "AuthRetryableFetchError" ||
        (authError.status ?? 0) >= 500;
      console.error("downloadMemberInvoiceAction auth lookup failed", {
        errorCode: authError.code,
      });
      return {
        ok: false,
        error: {
          code: isServerFailure ? "INTERNAL_ERROR" : "UNAUTHORIZED",
          message: ERROR_MESSAGES[
            isServerFailure ? "INTERNAL_ERROR" : "UNAUTHORIZED"
          ],
        },
      };
    }
    if (!user) {
      return {
        ok: false,
        error: {
          code: "UNAUTHORIZED",
          message: ERROR_MESSAGES.UNAUTHORIZED,
        },
      };
    }

    const { data: invoice, error: invoiceError } = await supabase
      .from("invoices")
      .select("file_path")
      .eq("id", parsedInvoiceId.data)
      .maybeSingle();

    if (invoiceError) {
      console.error("downloadMemberInvoiceAction invoice lookup failed", {
        errorCode: invoiceError.code,
      });
      return {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: ERROR_MESSAGES.INTERNAL_ERROR,
        },
      };
    }
    if (!invoice) {
      return {
        ok: false,
        error: {
          code: "NOT_FOUND",
          message: ERROR_MESSAGES.NOT_FOUND,
        },
      };
    }

    const { data: signedFile, error: signedUrlError } = await supabase.storage
      .from("invoices")
      .createSignedUrl(invoice.file_path, 60, { download: true });

    if (signedUrlError || !signedFile?.signedUrl) {
      console.error("downloadMemberInvoiceAction signed URL failed", {
        errorName: signedUrlError?.name ?? "UnknownError",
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
      data: { url: signedFile.signedUrl },
      message: "Enlace de descarga generado",
    };
  } catch (error) {
    console.error("downloadMemberInvoiceAction failed unexpectedly", {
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
