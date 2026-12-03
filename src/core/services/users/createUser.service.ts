import type { CreateUserParsedInput } from "@/core/schemas/users/createUser.schema";
import { createClient } from "@/lib/supabase/server";
import type { CreateUserResult } from "./createUser.types";

import { validateRole } from "./validateRole.service";
import { checkMemberConflicts } from "./checkMemberConflicts.service";
import { createAuthUser } from "./createAuthUser.service";
import { provisionUser } from "./provisionUser.service";
import { reconcileProvisionState } from "./reconcileProvisionState.service";
import { compensateAuthUser } from "./compensateAuthUser.service";
import { mapProvisionError, SERVICE_ERROR_MESSAGES } from "./createUser.errors";

type SessionClient = Awaited<ReturnType<typeof createClient>>;
export async function createUser(
  input: CreateUserParsedInput,
  supabase: SessionClient,
): Promise<CreateUserResult> {
  // 1. Validar rol
  const roleValidation = await validateRole(input, supabase);
  if (!roleValidation.ok) {
    return { ok: false, code: roleValidation.code, message: roleValidation.message };
  }
  const roleId = roleValidation.roleId;

  // 2. Verificar conflictos de socio (solo para role member)
  const conflictCheck = await checkMemberConflicts(input, supabase);
  if (!conflictCheck.ok) {
    return { ok: false, code: conflictCheck.code, message: conflictCheck.message };
  }

  // 3. Crear usuario en Auth
  const authResult = await createAuthUser(input);
  if (!authResult.ok) {
    return { ok: false, code: authResult.code, message: authResult.message };
  }
  const { userId, temporaryPassword } = authResult;

  // 4. Provisionar usuario (RPC que crea profile, user_roles, members en transacción)
  const provisionResult = await provisionUser(userId, input, supabase);
  if (provisionResult.ok) {
    return { ok: true, data: { userId, temporaryPassword } };
  }

  // 5. Si falló el RPC, reconciliar estado (puede haber commit silencioso)
  const provisionState = await reconcileProvisionState(
    supabase,
    userId,
    roleId,
    input.role,
  );

  if (provisionState === "committed") {
    return { ok: true, data: { userId, temporaryPassword } };
  }

  if (provisionState !== "rolled-back") {
    console.error("createUser: could not reconcile provisioning state", { userId });
    return { ok: false, code: "INTERNAL_ERROR" };
  }

  // 6. Rollback confirmado: compensar eliminando usuario de Auth
  const compensationOk = await compensateAuthUser(userId);
  if (!compensationOk) {
    return { ok: false, code: "INTERNAL_ERROR" };
  }

  // 7. Mapear error del RPC a código de negocio
  const code = mapProvisionError(provisionResult.rpcErrorCode);
  return {
    ok: false,
    code,
    message: SERVICE_ERROR_MESSAGES[code],
  };
}
