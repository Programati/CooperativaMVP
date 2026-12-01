"use client";

import { useQuery } from "@tanstack/react-query";

import { getMemberInvoicesAction } from "@/actions/member/getMemberInvoices.action";
import { getMemberProfileAction } from "@/actions/member/getMemberProfile.action";

const MEMBER_QUERY_ROOT = ["member"] as const;

export const memberQueryKeys = {
  invoices: (viewerId: string) =>
    [...MEMBER_QUERY_ROOT, viewerId, "invoices"] as const,
  profile: (viewerId: string) =>
    [...MEMBER_QUERY_ROOT, viewerId, "profile"] as const,
};

export function useMemberInvoices(viewerId: string) {
  return useQuery({
    queryKey: memberQueryKeys.invoices(viewerId),
    queryFn: async () => {
      const result = await getMemberInvoicesAction();
      if (!result.ok) throw new Error(result.error.message);
      return result.data;
    },
    staleTime: 2 * 60_000,
    gcTime: 30 * 60_000,
  });
}

export function useMemberProfile(viewerId: string) {
  return useQuery({
    queryKey: memberQueryKeys.profile(viewerId),
    queryFn: async () => {
      const result = await getMemberProfileAction();
      if (!result.ok) throw new Error(result.error.message);
      return result.data;
    },
    staleTime: 2 * 60_000,
    gcTime: 30 * 60_000,
  });
}
