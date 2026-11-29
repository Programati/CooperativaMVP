import type { ErrorCode } from "@/core/types/action-result";
import type { ListUsersInput } from "@/core/schemas/users/listUsers.schema";
import type { UserListItem } from "@/core/types/users/listUsers.types";
import { createClient } from "@/lib/supabase/server";

type ListUsersErrorCode = Extract<ErrorCode, "INTERNAL_ERROR">;

export type ListUsersResult =
  | { ok: true; data: UserListItem[] }
  | { ok: false; code: ListUsersErrorCode };

function normalizeForSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");
}

export async function listUsers(
  input: ListUsersInput,
): Promise<ListUsersResult> {
  try {
    const supabase = await createClient();
    const [
      { data: profiles, error: profilesError },
      { data: assignments, error: assignmentsError },
    ] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, email, name, last_name, status")
        .order("last_name", { ascending: true })
        .order("name", { ascending: true }),
      supabase.from("user_roles").select("user_id, roles(code, name)"),
    ]);

    if (profilesError) {
      console.error("listUsers: profile query failed", {
        errorCode: profilesError.code,
      });
      return { ok: false, code: "INTERNAL_ERROR" };
    }

    if (!profiles.length) return { ok: true, data: [] };

    if (assignmentsError) {
      console.error("listUsers: role query failed", {
        errorCode: assignmentsError.code,
      });
      return { ok: false, code: "INTERNAL_ERROR" };
    }

    const rolesByUserId = new Map<
      string,
      { code: string; name: string }[]
    >();

    for (const assignment of assignments) {
      if (!assignment.roles) {
        console.error("listUsers: role assignment references a missing role");
        return { ok: false, code: "INTERNAL_ERROR" };
      }

      const currentRoles = rolesByUserId.get(assignment.user_id) ?? [];
      currentRoles.push({
        code: assignment.roles.code,
        name: assignment.roles.name,
      });
      rolesByUserId.set(assignment.user_id, currentRoles);
    }

    const searchTerm = normalizeForSearch(input.search ?? "");
    const filteredProfiles = profiles.filter((profile) => {
      if (input.status && profile.status !== input.status) return false;

      const roles = rolesByUserId.get(profile.id) ?? [];
      if (input.roleCode && !roles.some((role) => role.code === input.roleCode)) {
        return false;
      }

      if (!searchTerm) return true;

      return [profile.name, profile.last_name, profile.email].some((value) =>
        normalizeForSearch(value).includes(searchTerm),
      );
    });

    const users = filteredProfiles.map(
      (profile): UserListItem => ({
        id: profile.id,
        name: profile.name,
        lastName: profile.last_name,
        email: profile.email,
        roles: rolesByUserId.get(profile.id) ?? [],
        status: profile.status,
      }),
    );

    return { ok: true, data: users };
  } catch (error) {
    console.error("listUsers failed unexpectedly", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return { ok: false, code: "INTERNAL_ERROR" };
  }
}
