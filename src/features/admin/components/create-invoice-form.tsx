"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type ChangeEvent,
  type SubmitEvent,
} from "react";
import { CheckCircleIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import { toast } from "sonner";

import { createInvoiceAction } from "@/actions/invoices/createInvoice.action";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { FieldErrors } from "@/core/types/action-result";
import type { CreateInvoiceData } from "@/core/types/invoices/createInvoice.types";
import type { InvoiceMemberSearchResult } from "@/core/types/invoices/searchInvoiceMembers.types";
import { useInvoiceMemberSearch } from "@/features/admin/invoices/queries";
import { useResetFormStateOnNavigation } from "@/hooks/use-reset-form-state-on-navigation";

type CreateInvoiceFormProps = {
  viewerId: string;
};

const SEARCH_DEBOUNCE_MS = 300;

function getMemberLabel(member: InvoiceMemberSearchResult) {
  return `Socio ${member.memberNumber} — ${member.lastName}, ${member.name} · Documento ${member.documentNumber}`;
}

export function CreateInvoiceForm({ viewerId }: CreateInvoiceFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [memberSearch, setMemberSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedMember, setSelectedMember] =
    useState<InvoiceMemberSearchResult | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [createdInvoice, setCreatedInvoice] =
    useState<CreateInvoiceData | null>(null);
  const [createdMemberNumber, setCreatedMemberNumber] = useState<string | null>(
    null,
  );
  const [isPending, startTransition] = useTransition();

  useResetFormStateOnNavigation(() => {
    setFieldErrors({});
    setFormError(null);
  });

  useEffect(() => {
    const timeoutId = window.setTimeout(
      () => setDebouncedSearch(memberSearch.trim()),
      SEARCH_DEBOUNCE_MS,
    );

    return () => window.clearTimeout(timeoutId);
  }, [memberSearch]);

  const searchTerm = selectedMember ? "" : debouncedSearch.trim().toLowerCase();
  const isDebouncing =
    !selectedMember &&
    memberSearch.trim().toLowerCase() !== debouncedSearch.trim().toLowerCase();
  const memberSearchQuery = useInvoiceMemberSearch(viewerId, searchTerm);

  function clearFieldError(field: string) {
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError(null);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setSelectedFile(event.currentTarget.files?.[0] ?? null);
    clearFieldError("file");
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);
    setCreatedInvoice(null);
    setCreatedMemberNumber(null);

    const formData = new FormData(event.currentTarget);
    formData.set("memberId", selectedMember?.memberId ?? "");
    const submittedMember = selectedMember;

    startTransition(async () => {
      try {
        const result = await createInvoiceAction(formData);

        if (!result.ok) {
          if (result.error.code === "VALIDATION_ERROR") {
            const errors = result.error.fieldErrors ?? {};
            setFieldErrors(errors);
            if (Object.keys(errors).length === 0) {
              setFormError(result.error.message);
            }
          } else {
            setFormError(result.error.message);
          }
          return;
        }

        setCreatedInvoice(result.data);
        setCreatedMemberNumber(submittedMember?.memberNumber ?? null);
        setSelectedMember(null);
        setMemberSearch("");
        setDebouncedSearch("");
        setSelectedFile(null);
        formRef.current?.reset();
        toast.success("La factura se cargó correctamente.");
      } catch (error) {
        console.error("CreateInvoiceForm request failed", {
          errorName: error instanceof Error ? error.name : "UnknownError",
        });
        setFormError("No se pudo completar el registro. Inténtalo nuevamente.");
      }
    });
  }

  const memberError = fieldErrors.memberId?.[0];
  const invoiceNumberError = fieldErrors.invoiceNumber?.[0];
  const periodError = fieldErrors.period?.[0];
  const fileError = fieldErrors.file?.[0];
  const displayedFormError = formError ?? fieldErrors._form?.[0];
  const canSearchMembers = searchTerm.length >= 2;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Datos de la factura</CardTitle>
        <CardDescription>
          Selecciona un socio, indica el número y el período, y adjunta el PDF.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          ref={formRef}
          id="create-invoice-form"
          onSubmit={handleSubmit}
          noValidate
        >
          <FieldGroup className="gap-6">
            {displayedFormError && (
              <Alert variant="destructive">
                <AlertTitle>No se pudo registrar la factura</AlertTitle>
                <AlertDescription>{displayedFormError}</AlertDescription>
              </Alert>
            )}

            {createdInvoice && (
              <Alert>
                <AlertTitle>Factura registrada</AlertTitle>
                <AlertDescription>
                  Factura {createdInvoice.invoiceNumber} del período{" "}
                  {createdInvoice.period.slice(0, 7)} asociada al socio{" "}
                  {createdMemberNumber ?? createdInvoice.memberId}.
                </AlertDescription>
              </Alert>
            )}

            <Field data-invalid={Boolean(memberError)} className="max-w-2xl">
              <FieldLabel htmlFor="create-invoice-member">
                Buscar socio
              </FieldLabel>
              <Input
                id="create-invoice-member"
                type="search"
                autoComplete="off"
                maxLength={100}
                placeholder="Número, apellido, nombre o documento"
                value={
                  selectedMember ? getMemberLabel(selectedMember) : memberSearch
                }
                disabled={isPending}
                aria-invalid={Boolean(memberError)}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  if (selectedMember) setDebouncedSearch("");
                  setSelectedMember(null);
                  setMemberSearch(value);
                  clearFieldError("memberId");
                }}
              />
              {selectedMember && (
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">
                    {selectedMember.isActive
                      ? "Socio activo"
                      : "Socio inactivo"}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    Socio seleccionado
                  </span>
                </div>
              )}
              {!selectedMember &&
                isDebouncing &&
                memberSearch.trim().length >= 2 && (
                  <div
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                    role="status"
                  >
                    <Spinner />
                    Buscando socios...
                  </div>
                )}
              {!selectedMember &&
                !isDebouncing &&
                memberSearchQuery.isFetching && (
                  <div
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                    role="status"
                  >
                    <Spinner />
                    Buscando socios...
                  </div>
                )}
              {!selectedMember &&
                !isDebouncing &&
                canSearchMembers &&
                memberSearchQuery.isError && (
                  <Alert variant="destructive">
                    <AlertTitle>No se pudo buscar socios</AlertTitle>
                    <AlertDescription>
                      {memberSearchQuery.error.message}
                    </AlertDescription>
                  </Alert>
                )}
              {!selectedMember &&
                !isDebouncing &&
                !memberSearchQuery.isFetching &&
                canSearchMembers &&
                memberSearchQuery.data?.length === 0 && (
                  <p className="text-sm text-muted-foreground" role="status">
                    No se encontraron socios con esos datos.
                  </p>
                )}
              {!selectedMember &&
                !isDebouncing &&
                !memberSearchQuery.isFetching &&
                memberSearchQuery.data &&
                memberSearchQuery.data.length > 0 && (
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
                        disabled={isPending}
                        onClick={() => {
                          setSelectedMember(member);
                          setMemberSearch(getMemberLabel(member));
                          clearFieldError("memberId");
                        }}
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
                )}
              <FieldDescription>
                Escribe al menos 2 caracteres para buscar por número de socio,
                apellido, nombre o documento.
              </FieldDescription>
              <FieldError>{memberError}</FieldError>
            </Field>

            <FieldGroup className="grid max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(invoiceNumberError)}>
                <FieldLabel htmlFor="create-invoice-number">
                  Número de factura
                </FieldLabel>
                <Input
                  id="create-invoice-number"
                  name="invoiceNumber"
                  autoComplete="off"
                  maxLength={50}
                  required
                  disabled={isPending}
                  aria-invalid={Boolean(invoiceNumberError)}
                  onChange={() => clearFieldError("invoiceNumber")}
                />
                <FieldError>{invoiceNumberError}</FieldError>
              </Field>

              <Field data-invalid={Boolean(periodError)}>
                <FieldLabel htmlFor="create-invoice-period">Período</FieldLabel>
                <Input
                  id="create-invoice-period"
                  name="period"
                  type="month"
                  required
                  disabled={isPending}
                  aria-invalid={Boolean(periodError)}
                  onChange={() => clearFieldError("period")}
                />
                <FieldDescription>Se acepta cualquier mes.</FieldDescription>
                <FieldError>{periodError}</FieldError>
              </Field>
            </FieldGroup>

            <Field data-invalid={Boolean(fileError)} className="max-w-2xl">
              <FieldLabel htmlFor="create-invoice-file">Archivo PDF</FieldLabel>
              <Input
                ref={fileInputRef}
                id="create-invoice-file"
                name="file"
                type="file"
                accept="application/pdf,.pdf"
                required
                disabled={isPending}
                aria-invalid={Boolean(fileError)}
                tabIndex={-1}
                className="sr-only"
                onChange={handleFileChange}
              />
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isPending}
                  aria-label={
                    selectedFile
                      ? "Cambiar archivo PDF"
                      : "Seleccionar archivo PDF"
                  }
                  onClick={() => fileInputRef.current?.click()}
                >
                  <UploadSimpleIcon data-icon="inline-start" />
                  {selectedFile ? "Cambiar PDF" : "Seleccionar PDF"}
                </Button>
                {selectedFile ? (
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <Badge variant="success">
                      <CheckCircleIcon data-icon="inline-start" />
                      PDF cargado
                    </Badge>
                    <span
                      className="max-w-full truncate text-sm text-muted-foreground"
                      title={selectedFile.name}
                    >
                      {selectedFile.name}
                    </span>
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">
                    Ningún PDF seleccionado
                  </span>
                )}
              </div>
              <FieldDescription>
                PDF de hasta 10 MiB. El archivo se guarda en almacenamiento
                privado.
              </FieldDescription>
              <FieldError>{fileError}</FieldError>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
      <CardFooter className="justify-end">
        <Button type="submit" form="create-invoice-form" disabled={isPending}>
          {isPending ? (
            <>
              <Spinner data-icon="inline-start" />
              Registrando factura...
            </>
          ) : (
            <>
              <UploadSimpleIcon data-icon="inline-start" />
              Registrar factura
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}
