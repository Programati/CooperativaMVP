import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/core/types/database.types";
import { env, getServiceRoleKey } from "@/lib/env";

// Solo para la API de administración de Auth (createUser, ban_duration).
// Instanciar por petición; nunca para lecturas/escrituras de negocio.
export function createAdminClient() {
  return createClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    getServiceRoleKey(),
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    },
  );
}
