import type { SupabaseClient } from "@supabase/supabase-js";

import { ERROR_MESSAGES } from "@/core/errors/action-error-messages";
import { getCurrentUser } from "@/core/services/auth/getCurrentUser.service";
import type { ActionResult } from "@/core/types/action-result";
import type { Database } from "@/core/types/database.types";
import { createClient } from "@/lib/supabase/server";

type SessionClient = SupabaseClient<Database>;

export async function getInvoiceManagerClient(): Promise<
  ActionResult<SessionClient>
> {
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
    console.error("getInvoiceManagerClient permission lookup failed", {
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

  return {
    ok: true,
    data: supabase,
    message: "Permiso confirmado",
  };
}
