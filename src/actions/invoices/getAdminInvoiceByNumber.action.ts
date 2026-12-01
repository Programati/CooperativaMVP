"use server";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import { toFieldErrors } from "@/core/errors/zod-field-errors";
import { invoiceNumberSchema } from "@/core/schemas/invoices/invoiceNumber.schema";
import { getAdminInvoiceByNumber } from "@/core/services/invoices/getAdminInvoiceByNumber.service";
import { getInvoiceManagerClient } from "@/core/services/invoices/getInvoiceManagerClient.service";
import type { ActionResult } from "@/core/types/action-result";
import type { AdminInvoiceDetails } from "@/core/types/invoices/adminInvoice.types";

export async function getAdminInvoiceByNumberAction(
  invoiceNumber: string,
): Promise<ActionResult<AdminInvoiceDetails>> {
  try {
    const access = await getInvoiceManagerClient();
    if (!access.ok) return access;

    const parsed = invoiceNumberSchema.safeParse(invoiceNumber);
    if (!parsed.success) {
      return {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          message: ERROR_MESSAGES.VALIDATION_ERROR,
          fieldErrors: toFieldErrors(parsed.error),
        },
      };
    }

    return await getAdminInvoiceByNumber(parsed.data, access.data);
  } catch (error) {
    console.error("getAdminInvoiceByNumberAction failed unexpectedly", {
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
