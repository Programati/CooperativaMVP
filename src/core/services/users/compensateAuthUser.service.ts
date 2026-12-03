import { createAdminClient } from "@/lib/supabase/admin";

export async function compensateAuthUser(userId: string): Promise<boolean> {
  const admin = createAdminClient();
  const { error: deleteAuthError } = await admin.auth.admin.deleteUser(userId);

  if (deleteAuthError) {
    console.error("createUser: auth compensation failed", {
      userId,
      errorCode: deleteAuthError.code,
    });
    return false;
  }

  return true;
}