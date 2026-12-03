import type { CreateUserParsedInput } from "@/core/schemas/users/createUser.schema";
import { createClient } from "@/lib/supabase/server";

type SessionClient = Awaited<ReturnType<typeof createClient>>;

export type ProvisionState = "committed" | "rolled-back" | "unknown";

export async function reconcileProvisionState(
  supabase: SessionClient,
  userId: string,
  roleId: string,
  role: CreateUserParsedInput["role"],
): Promise<ProvisionState> {
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("status, must_change_password")
    .eq("id", userId)
    .maybeSingle();

  if (profileError || !profile) return "unknown";

  const { data: assignedRoles, error: rolesError } = await supabase
    .from("user_roles")
    .select("role_id")
    .eq("user_id", userId);

  if (rolesError || !assignedRoles) return "unknown";

  let member: { id: string; is_active: boolean } | null = null;
  if (role === "member") {
    const { data, error } = await supabase
      .from("members")
      .select("id, is_active")
      .eq("profile_id", userId)
      .maybeSingle();

    if (error) return "unknown";
    member = data;
  }

  const isCommitted =
    profile.status === "pending" &&
    profile.must_change_password &&
    assignedRoles.length === 1 &&
    assignedRoles[0]?.role_id === roleId &&
    (role === "admin" || member?.is_active === true);
  if (isCommitted) return "committed";

  const isRolledBack =
    profile.status === "pending" &&
    assignedRoles.length === 0 &&
    (role === "admin" || member === null);

  return isRolledBack ? "rolled-back" : "unknown";
}