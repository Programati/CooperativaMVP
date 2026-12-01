"use server";

import { z } from "zod";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import { deleteInvoice } from "@/core/services/invoices/deleteInvoice.service";
import { getInvoiceManagerClient } from "@/core/services/invoices/getInvoiceManagerClient.service";
import type { ActionResult } from "@/core/types/action-result";
import type { DeleteInvoiceData } from "@/core/types/invoices/adminInvoice.types";

const invoiceIdSchema = z.string().uuid();

export async function deleteInvoiceAction(
  invoiceId: string,
): Promise<ActionResult<DeleteInvoiceData>> {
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

    return await deleteInvoice(parsedInvoiceId.data, access.data);
  } catch (error) {
    console.error("deleteInvoiceAction failed unexpectedly", {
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
