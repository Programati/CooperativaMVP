"use server";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import { toFieldErrors } from "@/core/errors/zod-field-errors";
import { invoicePdfFileSchema } from "@/core/schemas/invoices/invoicePdfFile.schema";
import {
  extractInvoicePdfData,
  InvoicePdfExtractionError,
} from "@/core/services/invoices/extractInvoicePdfData.service";
import { getInvoiceManagerClient } from "@/core/services/invoices/getInvoiceManagerClient.service";
import type { ActionResult } from "@/core/types/action-result";
import type { ExtractedInvoicePdfData } from "@/core/types/invoices/extractedInvoicePdf.types";

export async function extractInvoicePdfAction(
  formData: FormData,
): Promise<ActionResult<ExtractedInvoicePdfData>> {
  try {
    const access = await getInvoiceManagerClient();
    if (!access.ok) return access;

    const parsedFile = await invoicePdfFileSchema.safeParseAsync(
      formData.get("file"),
    );
    if (!parsedFile.success) {
      return {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          message: ERROR_MESSAGES.VALIDATION_ERROR,
          fieldErrors: toFieldErrors(parsedFile.error),
        },
      };
    }

    try {
      return {
        ok: true,
        data: await extractInvoicePdfData(parsedFile.data),
        message: "Datos extraídos del PDF",
      };
    } catch (error) {
      if (error instanceof InvoicePdfExtractionError) {
        return {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: error.message,
            fieldErrors: { file: [error.message] },
          },
        };
      }

      console.error("extractInvoicePdfAction parsing failed", {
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
  } catch (error) {
    console.error("extractInvoicePdfAction failed unexpectedly", {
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
