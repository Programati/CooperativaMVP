"use client";

import { useQuery } from "@tanstack/react-query";

import { searchInvoiceMembersAction } from "@/actions/invoices/searchInvoiceMembers.action";

const ADMIN_INVOICES_QUERY_ROOT = ["admin", "invoices"] as const;

export const adminInvoiceQueryKeys = {
  memberSearch: (viewerId: string, search: string) =>
    [...ADMIN_INVOICES_QUERY_ROOT, "member-search", viewerId, search] as const,
};

export function useInvoiceMemberSearch(viewerId: string, search: string) {
  const normalizedSearch = search.trim().toLowerCase();

  return useQuery({
    queryKey: adminInvoiceQueryKeys.memberSearch(viewerId, normalizedSearch),
    queryFn: async () => {
      const result = await searchInvoiceMembersAction(normalizedSearch);
      if (!result.ok) throw new Error(result.error.message);
      return result.data;
    },
    enabled: normalizedSearch.length >= 2,
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
  });
}
