"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { getUserAction } from "@/actions/users/getUser.action";
import { listUsersAction } from "@/actions/users/listUsers.action";
import type { ListUsersInput } from "@/core/schemas/users/listUsers.schema";

const ADMIN_USERS_QUERY_ROOT = ["admin", "users"] as const;

export const adminUserQueryKeys = {
  lists: () => [...ADMIN_USERS_QUERY_ROOT, "list"] as const,
  list: (viewerId: string, filters: ListUsersInput) =>
    [...adminUserQueryKeys.lists(), viewerId, filters] as const,
  details: () => [...ADMIN_USERS_QUERY_ROOT, "detail"] as const,
  detailsForUser: (viewerId: string, userId: string) =>
    [...adminUserQueryKeys.details(), viewerId, userId] as const,
  detail: (viewerId: string, userId: string, canReadMember: boolean) =>
    [...adminUserQueryKeys.detailsForUser(viewerId, userId), canReadMember] as const,
};

export function useAdminUsers(viewerId: string, filters: ListUsersInput) {
  return useQuery({
    queryKey: adminUserQueryKeys.list(viewerId, filters),
    queryFn: async () => {
      const result = await listUsersAction(filters);
      if (!result.ok) throw new Error(result.error.message);
      return result.data;
    },
    placeholderData: keepPreviousData,
    staleTime: 2 * 60_000,
    gcTime: 30 * 60_000,
  });
}

export function useAdminUserDetail(
  viewerId: string,
  userId: string,
  canReadMember: boolean,
  enabled = true,
) {
  return useQuery({
    queryKey: adminUserQueryKeys.detail(viewerId, userId, canReadMember),
    queryFn: async () => {
      const result = await getUserAction({ userId });
      if (!result.ok) throw new Error(result.error.message);
      return result.data;
    },
    enabled,
  });
}
