"use client";

import { Badge } from "@/components/ui/badge";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { InvoiceMemberSearchResult } from "@/core/types/invoices/searchInvoiceMembers.types";
import { MemberSearchResults } from "./MemberSearchResults";

interface MemberSearchFieldProps {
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
  memberError: string | undefined;
  onSearchChange: (value: string) => void;
  onSelectMember: (member: InvoiceMemberSearchResult | null) => void;
  onClearFieldError: (field: string) => void;
  getMemberLabel: (member: InvoiceMemberSearchResult) => string;
}

export function MemberSearchField({
  memberSearch,
  debouncedSearch,
  selectedMember,
  isFormBusy,
  memberSearchQuery,
  memberError,
  onSearchChange,
  onSelectMember,
  onClearFieldError,
  getMemberLabel,
}: MemberSearchFieldProps) {
  return (
    <Field data-invalid={Boolean(memberError)} className="max-w-2xl">
      <FieldLabel htmlFor="create-invoice-member">Buscar socio</FieldLabel>
      <Input
        id="create-invoice-member"
        type="search"
        autoComplete="off"
        maxLength={100}
        placeholder="Número, apellido, nombre o documento"
        value={selectedMember ? getMemberLabel(selectedMember) : memberSearch}
        disabled={isFormBusy}
        aria-invalid={Boolean(memberError)}
        onChange={(event) => {
          const value = event.currentTarget.value;
          if (selectedMember) {
            onSearchChange("");
          }
          onSelectMember(null);
          onSearchChange(value);
          onClearFieldError("memberId");
        }}
      />
      {selectedMember && (
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">
            {selectedMember.isActive ? "Socio activo" : "Socio inactivo"}
          </Badge>
          <span className="text-sm text-muted-foreground">Socio seleccionado</span>
        </div>
      )}
      <MemberSearchResults
        memberSearch={memberSearch}
        debouncedSearch={debouncedSearch}
        selectedMember={selectedMember}
        isFormBusy={isFormBusy}
        memberSearchQuery={memberSearchQuery}
        onSelectMember={onSelectMember}
        getMemberLabel={getMemberLabel}
      />
      <FieldDescription>
        Escribe al menos 2 caracteres para buscar por número de socio,
        apellido, nombre o documento.
      </FieldDescription>
      <FieldError>{memberError}</FieldError>
    </Field>
  );
}
