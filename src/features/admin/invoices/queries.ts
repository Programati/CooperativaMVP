"use client";

import { useQuery } from "@tanstack/react-query";

import { getAdminInvoiceByNumberAction } from "@/actions/invoices/getAdminInvoiceByNumber.action";
import { searchInvoiceMembersAction } from "@/actions/invoices/searchInvoiceMembers.action";

const ADMIN_INVOICES_QUERY_ROOT = ["admin", "invoices"] as const;

export const adminInvoiceQueryKeys = {
  memberSearch: (viewerId: string, search: string) =>
    [...ADMIN_INVOICES_QUERY_ROOT, "member-search", viewerId, search] as const,
  invoiceByNumberRoot: (viewerId: string) =>
    [...ADMIN_INVOICES_QUERY_ROOT, "by-number", viewerId] as const,
  invoiceByNumber: (viewerId: string, invoiceNumber: string) =>
    [
      ...adminInvoiceQueryKeys.invoiceByNumberRoot(viewerId),
      invoiceNumber,
    ] as const,
};

export function adminInvoiceByNumberQueryOptions(
  viewerId: string,
  invoiceNumber: string,
) {
  const normalizedNumber = invoiceNumber.trim();

  return {
    queryKey: adminInvoiceQueryKeys.invoiceByNumber(
      viewerId,
      normalizedNumber,
    ),
    queryFn: () => getAdminInvoiceByNumberAction(normalizedNumber),
    staleTime: 0,
    gcTime: 5 * 60_000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  };
}

export function useAdminInvoiceByNumber(
  viewerId: string,
  invoiceNumber: string | null,
) {
  const normalizedNumber = invoiceNumber?.trim() ?? "";

  return useQuery({
    ...adminInvoiceByNumberQueryOptions(viewerId, normalizedNumber),
    enabled: normalizedNumber.length > 0,
  });
}

export function invoiceMemberSearchQueryOptions(
  viewerId: string,
  search: string,
) {
  const normalizedSearch = search.trim().toLowerCase();

  return {
    queryKey: adminInvoiceQueryKeys.memberSearch(viewerId, normalizedSearch),
    queryFn: async () => {
      const result = await searchInvoiceMembersAction(normalizedSearch);
      if (!result.ok) throw new Error(result.error.message);
      return result.data;
    },
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
  };
}

export function useInvoiceMemberSearch(viewerId: string, search: string) {
  const normalizedSearch = search.trim().toLowerCase();

  return useQuery({
    ...invoiceMemberSearchQueryOptions(viewerId, normalizedSearch),
    enabled: normalizedSearch.length >= 2,
  });
}
