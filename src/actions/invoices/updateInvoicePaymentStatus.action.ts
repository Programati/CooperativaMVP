"use server";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import { updateInvoicePaymentStatus } from "@/core/services/invoices/updateInvoicePaymentStatus.service";
import { getInvoiceManagerClient } from "@/core/services/invoices/getInvoiceManagerClient.service";
import { updateInvoicePaymentStatusSchema } from "@/core/schemas/invoices/updateInvoicePaymentStatus.schema";
import type { ActionResult } from "@/core/types/action-result";
import type { UpdateInvoicePaymentStatusData } from "@/core/types/invoices/adminInvoice.types";

export async function updateInvoicePaymentStatusAction(
  invoiceId: string,
  isPaid: boolean,
): Promise<ActionResult<UpdateInvoicePaymentStatusData>> {
  try {
    const access = await getInvoiceManagerClient();
    if (!access.ok) return access;

    const parsed = updateInvoicePaymentStatusSchema.safeParse({
      invoiceId,
      isPaid,
    });
    if (!parsed.success) {
      return {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          message: ERROR_MESSAGES.VALIDATION_ERROR,
        },
      };
    }

    return await updateInvoicePaymentStatus(
      parsed.data.invoiceId,
      parsed.data.isPaid,
      access.data,
    );
  } catch (error) {
    console.error("updateInvoicePaymentStatusAction failed unexpectedly", {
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
