"use server";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import { toFieldErrors } from "@/core/errors/zod-field-errors";
import { searchInvoiceMembersSchema } from "@/core/schemas/invoices/searchInvoiceMembers.schema";
import { searchInvoiceMembers } from "@/core/services/invoices/searchInvoiceMembers.service";
import type { ActionResult } from "@/core/types/action-result";
import type { InvoiceMemberSearchResult } from "@/core/types/invoices/searchInvoiceMembers.types";
import { createClient } from "@/lib/supabase/server";

export async function searchInvoiceMembersAction(
  search: string,
): Promise<ActionResult<InvoiceMemberSearchResult[]>> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      const isServerFailure =
        authError !== null &&
        (authError.name === "AuthRetryableFetchError" ||
          (authError.status ?? 0) >= 500);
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

    const parsed = searchInvoiceMembersSchema.safeParse({ search });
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

    return await searchInvoiceMembers(parsed.data.search, supabase);
  } catch (error) {
    console.error("searchInvoiceMembersAction failed unexpectedly", {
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
