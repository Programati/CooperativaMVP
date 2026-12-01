import { listUsersSchema } from "@/core/schemas/users/listUsers.schema";

type UsersListFilters = {
  search?: string;
  roleFilter: "all" | "admin" | "member";
  statusFilter: "all" | "pending" | "active" | "inactive";
};

const USERS_LIST_PATH = "/admin/users";

export function buildUsersListHref({
  search,
  roleFilter,
  statusFilter,
}: UsersListFilters) {
  const searchParams = new URLSearchParams();

  if (search) searchParams.set("search", search);
  if (roleFilter !== "all") searchParams.set("roleCode", roleFilter);
  if (statusFilter !== "active") searchParams.set("status", statusFilter);

  const query = searchParams.toString();
  return query ? `${USERS_LIST_PATH}?${query}` : USERS_LIST_PATH;
}

export function buildUserDetailHref(userId: string, returnTo: string) {
  const searchParams = new URLSearchParams({ returnTo });
  return `${USERS_LIST_PATH}/${encodeURIComponent(userId)}?${searchParams.toString()}`;
}

export function normalizeUsersListHref(returnTo?: string | string[]) {
  if (typeof returnTo !== "string") return USERS_LIST_PATH;

  if (
    returnTo !== USERS_LIST_PATH &&
    !returnTo.startsWith(`${USERS_LIST_PATH}?`)
  ) {
    return USERS_LIST_PATH;
  }

  const query = returnTo.slice(USERS_LIST_PATH.length + 1);
  const searchParams = new URLSearchParams(query);
  const parsedFilters = listUsersSchema.safeParse({
    search: searchParams.get("search") ?? undefined,
    roleCode: searchParams.get("roleCode") ?? "all",
    status: searchParams.get("status") ?? "active",
  });

  if (!parsedFilters.success) return USERS_LIST_PATH;

  return buildUsersListHref({
    search: parsedFilters.data.search,
    roleFilter: parsedFilters.data.roleCode ?? "all",
    statusFilter: parsedFilters.data.status ?? "active",
  });
}
