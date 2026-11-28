import type { ErrorCode } from "@/core/types/action-result";
import type { ListUsersInput } from "@/core/schemas/users/listUsers.schema";
import type { UserListItem } from "@/core/types/users/listUsers.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type ListUsersErrorCode = Extract<ErrorCode, "INTERNAL_ERROR">;

export type ListUsersResult =
  | { ok: true; data: UserListItem[] }
  | { ok: false; code: ListUsersErrorCode };

const AUTH_PAGE_SIZE = 1000;

function normalizeForSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");
}

async function getEmailsByUserId(
  userIds: Set<string>,
): Promise<Map<string, string> | null> {
  const admin = createAdminClient();
  const emails = new Map<string, string>();
  let page = 1;

  while (emails.size < userIds.size) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: AUTH_PAGE_SIZE,
    });

    if (error) {
      console.error("listUsers: could not read Auth users", {
        errorName: error.name,
      });
      return null;
    }

    for (const user of data.users) {
      if (userIds.has(user.id) && user.email) {
        emails.set(user.id, user.email);
      }
    }

    if (data.users.length < AUTH_PAGE_SIZE) break;
    page += 1;
  }

  if (emails.size !== userIds.size) {
    console.error("listUsers: profile email data is inconsistent");
    return null;
  }

  return emails;
}

export async function listUsers(
  input: ListUsersInput,
): Promise<ListUsersResult> {
  try {
    const supabase = await createClient();
    const { data: profiles, error: profilesError } = await supabase
      .from("profiles")
      .select("id, name, last_name, status")
      .order("last_name", { ascending: true })
      .order("name", { ascending: true });

    if (profilesError) {
      console.error("listUsers: profile query failed", {
        errorCode: profilesError.code,
      });
      return { ok: false, code: "INTERNAL_ERROR" };
    }

    if (!profiles.length) return { ok: true, data: [] };

    const { data: assignments, error: assignmentsError } = await supabase
      .from("user_roles")
      .select("user_id, roles(code, name)");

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

    const emailsByUserId = await getEmailsByUserId(
      new Set(profiles.map(({ id }) => id)),
    );
    if (!emailsByUserId) {
      return { ok: false, code: "INTERNAL_ERROR" };
    }

    const searchTerm = normalizeForSearch(input.search ?? "");
    const filteredProfiles = profiles.filter((profile) => {
      if (input.status && profile.status !== input.status) return false;

      const roles = rolesByUserId.get(profile.id) ?? [];
      if (input.roleCode && !roles.some((role) => role.code === input.roleCode)) {
        return false;
      }

      if (!searchTerm) return true;

      const email = emailsByUserId.get(profile.id);
      if (!email) return false;

      return [profile.name, profile.last_name, email].some((value) =>
        normalizeForSearch(value).includes(searchTerm),
      );
    });

    const users = filteredProfiles.map((profile): UserListItem => {
      const email = emailsByUserId.get(profile.id);
      if (!email) {
        throw new Error("A user profile is missing its Auth email.");
      }

      return {
        id: profile.id,
        name: profile.name,
        lastName: profile.last_name,
        email,
        roles: rolesByUserId.get(profile.id) ?? [],
        status: profile.status,
      };
    });

    return { ok: true, data: users };
  } catch (error) {
    console.error("listUsers failed unexpectedly", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return { ok: false, code: "INTERNAL_ERROR" };
  }
}
