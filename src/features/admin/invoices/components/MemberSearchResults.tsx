"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { InvoiceMemberSearchResult } from "@/core/types/invoices/searchInvoiceMembers.types";

interface MemberSearchResultsProps {
  memberSearch: string;
  debouncedSearch: string;
  selectedMember: InvoiceMemberSearchResult | null;
  isFormBusy: boolean;
  memberSearchQuery: {
    isFetching: boolean;
    isError: boolean;
    error?: Error | null;
    data?: InvoiceMemberSearchResult[];
  };
  onSelectMember: (member: InvoiceMemberSearchResult) => void;
  getMemberLabel: (member: InvoiceMemberSearchResult) => string;
}

export function MemberSearchResults({
  memberSearch,
  debouncedSearch,
  selectedMember,
  isFormBusy,
  memberSearchQuery,
  onSelectMember,
  getMemberLabel,
}: MemberSearchResultsProps) {
  const isDebouncing =
    !selectedMember &&
    memberSearch.trim().toLowerCase() !== debouncedSearch.trim().toLowerCase();
  const searchTerm = selectedMember ? "" : debouncedSearch.trim().toLowerCase();
  const canSearchMembers = searchTerm.length >= 2;

  if (selectedMember) {
    return null;
  }

  if (isDebouncing && memberSearch.trim().length >= 2) {
    return (
      <div
        className="flex items-center gap-2 text-sm text-muted-foreground"
        role="status"
      >
        <Spinner />
        Buscando socios...
      </div>
    );
  }

  if (!isDebouncing && canSearchMembers && memberSearchQuery.isFetching) {
    return (
      <div
        className="flex items-center gap-2 text-sm text-muted-foreground"
        role="status"
      >
        <Spinner />
        Buscando socios...
      </div>
    );
  }

  if (!isDebouncing && canSearchMembers && memberSearchQuery.isError) {
    return (
      <Alert variant="destructive">
        <AlertTitle>No se pudo buscar socios</AlertTitle>
        <AlertDescription>{memberSearchQuery.error?.message}</AlertDescription>
      </Alert>
    );
  }

  if (
    !isDebouncing &&
    canSearchMembers &&
    !memberSearchQuery.isFetching &&
    memberSearchQuery.data?.length === 0
  ) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        No se encontraron socios con esos datos.
      </p>
    );
  }

  if (
    !isDebouncing &&
    canSearchMembers &&
    !memberSearchQuery.isFetching &&
    memberSearchQuery.data &&
    memberSearchQuery.data.length > 0
  ) {
    return (
      <div
        className="flex max-h-60 flex-col gap-2 overflow-y-auto rounded-md border p-2"
        role="group"
        aria-label="Resultados de búsqueda de socios"
      >
        {memberSearchQuery.data.map((member) => (
          <Button
            key={member.memberId}
            type="button"
            variant="outline"
            className="h-auto justify-start whitespace-normal text-left"
            disabled={isFormBusy}
            onClick={() => onSelectMember(member)}
          >
            <span className="flex min-w-0 flex-col items-start gap-1">
              <span>{getMemberLabel(member)}</span>
              {!member.isActive && (
                <span className="text-xs text-muted-foreground">
                  Membresía inactiva
                </span>
              )}
            </span>
          </Button>
        ))}
      </div>
    );
  }

  return null;
}
