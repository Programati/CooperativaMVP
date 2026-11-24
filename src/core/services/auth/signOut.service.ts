import { createClient } from "@/lib/supabase/server";

export type SignOutResult =
  | { ok: true }
  | { ok: false; code: "INTERNAL_ERROR" };

// scope "local": solo cierra la sesión de este navegador.
export async function signOut(): Promise<SignOutResult> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });

  if (error) return { ok: false, code: "INTERNAL_ERROR" };
  return { ok: true };
}
