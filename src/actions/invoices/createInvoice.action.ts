"use server";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import { toFieldErrors } from "@/core/errors/zod-field-errors";
import { createInvoiceSchema } from "@/core/schemas/invoices/createInvoice.schema";
import { createInvoice } from "@/core/services/invoices/createInvoice.service";
import { getInvoiceManagerClient } from "@/core/services/invoices/getInvoiceManagerClient.service";
import type { ActionResult } from "@/core/types/action-result";
import type { CreateInvoiceData } from "@/core/types/invoices/createInvoice.types";

export async function createInvoiceAction(
  formData: FormData,
): Promise<ActionResult<CreateInvoiceData>> {
  try {
    const access = await getInvoiceManagerClient();
    if (!access.ok) return access;

    const parsed = await createInvoiceSchema.safeParseAsync({
      memberId: formData.get("memberId"),
      invoiceNumber: formData.get("invoiceNumber"),
      amount: formData.get("amount"),
      isPaid: formData.get("isPaid"),
      period: formData.get("period"),
      file: formData.get("file"),
    });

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

    return await createInvoice(parsed.data, access.data);
  } catch (error) {
    console.error("createInvoiceAction failed unexpectedly", {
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
