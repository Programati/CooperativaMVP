"use server";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import { toFieldErrors } from "@/core/errors/zod-field-errors";
import { createInvoiceSchema } from "@/core/schemas/invoices/createInvoice.schema";
import { createInvoice } from "@/core/services/invoices/createInvoice.service";
import { getCurrentUser } from "@/core/services/auth/getCurrentUser.service";
import type { ActionResult } from "@/core/types/action-result";
import type { CreateInvoiceData } from "@/core/types/invoices/createInvoice.types";
import { createClient } from "@/lib/supabase/server";

export async function createInvoiceAction(
  formData: FormData,
): Promise<ActionResult<CreateInvoiceData>> {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser.ok) {
      return {
        ok: false,
        error: {
          code: currentUser.code,
          message: ERROR_MESSAGES[currentUser.code],
        },
      };
    }

    if (currentUser.data.mustChangePassword) {
      return {
        ok: false,
        error: {
          code: "FORBIDDEN",
          message: ERROR_MESSAGES.FORBIDDEN,
        },
      };
    }

    const supabase = await createClient();
    const { data: canManageInvoices, error: permissionError } =
      await supabase.rpc("has_permission", { p_code: "invoices.manage" });

    if (permissionError) {
      console.error("createInvoiceAction permission lookup failed", {
        errorCode: permissionError.code,
      });
      return {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: ERROR_MESSAGES.INTERNAL_ERROR,
        },
      };
    }

    if (!canManageInvoices) {
      return {
        ok: false,
        error: {
          code: "FORBIDDEN",
          message: ERROR_MESSAGES.FORBIDDEN,
        },
      };
    }

    const parsed = await createInvoiceSchema.safeParseAsync({
      memberId: formData.get("memberId"),
      invoiceNumber: formData.get("invoiceNumber"),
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

    return await createInvoice(parsed.data, supabase);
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
