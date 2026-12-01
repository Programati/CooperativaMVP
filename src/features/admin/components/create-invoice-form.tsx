"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type ChangeEvent,
  type SubmitEvent,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircleIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import { toast } from "sonner";

import { createInvoiceAction } from "@/actions/invoices/createInvoice.action";
import { extractInvoicePdfAction } from "@/actions/invoices/extractInvoicePdf.action";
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
import { Switch } from "@/components/ui/switch";
import type { FieldErrors } from "@/core/types/action-result";
import type { CreateInvoiceData } from "@/core/types/invoices/createInvoice.types";
import type { InvoiceMemberSearchResult } from "@/core/types/invoices/searchInvoiceMembers.types";
import {
  invoiceMemberSearchQueryOptions,
  useInvoiceMemberSearch,
} from "@/features/admin/invoices/queries";
import { useResetFormStateOnNavigation } from "@/hooks/use-reset-form-state-on-navigation";

type CreateInvoiceFormProps = {
  viewerId: string;
};

const SEARCH_DEBOUNCE_MS = 300;

function getMemberLabel(member: InvoiceMemberSearchResult) {
  return `Socio ${member.memberNumber} — ${member.lastName}, ${member.name} · Documento ${member.documentNumber}`;
}

function formatAmount(amount: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
  }).format(amount);
}

export function CreateInvoiceForm({ viewerId }: CreateInvoiceFormProps) {
  const queryClient = useQueryClient();
  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [memberSearch, setMemberSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedMember, setSelectedMember] =
    useState<InvoiceMemberSearchResult | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [period, setPeriod] = useState("");
  const [amount, setAmount] = useState("");
  const [isPaid, setIsPaid] = useState(false);
  const [isExtractingPdf, setIsExtractingPdf] = useState(false);
  const [pdfExtractionFeedback, setPdfExtractionFeedback] = useState<{
    kind: "success" | "warning" | "error";
    message: string;
  } | null>(null);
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
  const canSearchMembers = searchTerm.length >= 2;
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
    const file = event.currentTarget.files?.[0] ?? null;
    setSelectedFile(file);
    setSelectedMember(null);
    setMemberSearch("");
    setDebouncedSearch("");
    setInvoiceNumber("");
    setPeriod("");
    setAmount("");
    setIsPaid(false);
    setFieldErrors({});
    setFormError(null);
    setCreatedInvoice(null);
    setCreatedMemberNumber(null);
    setPdfExtractionFeedback(null);

    if (file) void extractPdfData(file);
  }

  async function extractPdfData(file: File) {
    setIsExtractingPdf(true);

    try {
      const extractionFormData = new FormData();
      extractionFormData.set("file", file);
      const result = await extractInvoicePdfAction(extractionFormData);

      if (!result.ok) {
        setPdfExtractionFeedback({
          kind: "error",
          message:
            result.error.fieldErrors?.file?.[0] ?? result.error.message,
        });
        return;
      }

      const extracted = result.data;
      setInvoiceNumber(extracted.invoiceNumber);
      setPeriod(extracted.period);
      setAmount(extracted.amount);
      setMemberSearch(extracted.memberNumber);
      setDebouncedSearch(extracted.memberNumber);

      if (extracted.memberNumber.length < 2) {
        setPdfExtractionFeedback({
          kind: "warning",
          message:
            "Se extrajeron los datos, pero el número de socio es demasiado corto para verificarlo automáticamente. Selecciona el socio y confirma el documento.",
        });
        return;
      }

      try {
        const members = await queryClient.fetchQuery(
          invoiceMemberSearchQueryOptions(viewerId, extracted.memberNumber),
        );
        const matchedMember = members.find(
          (member) =>
            member.memberNumber.trim().toLowerCase() ===
              extracted.memberNumber.trim().toLowerCase() &&
            member.documentNumber.trim().toLowerCase() ===
              extracted.documentNumber.trim().toLowerCase(),
        );

        if (matchedMember) {
          setSelectedMember(matchedMember);
          setMemberSearch(getMemberLabel(matchedMember));
          setDebouncedSearch("");
          setPdfExtractionFeedback({
            kind: "success",
            message: `Datos extraídos. Se verificó el socio ${extracted.memberNumber} y el documento ${extracted.documentNumber}; revisa los campos antes de registrar.`,
          });
          return;
        }

        setPdfExtractionFeedback({
          kind: "warning",
          message: `Se extrajeron los datos, pero no se encontró una coincidencia exacta para el socio ${extracted.memberNumber} y el documento ${extracted.documentNumber}. Selecciona el socio correcto manualmente.`,
        });
      } catch (error) {
        console.error("CreateInvoiceForm member verification failed", {
          errorName: error instanceof Error ? error.name : "UnknownError",
        });
        setPdfExtractionFeedback({
          kind: "warning",
          message:
            "Se extrajeron los datos, pero no se pudo verificar el socio automáticamente. Selecciónalo en la búsqueda y confirma el documento.",
        });
      }
    } catch (error) {
      console.error("CreateInvoiceForm PDF extraction failed", {
        errorName: error instanceof Error ? error.name : "UnknownError",
      });
      setPdfExtractionFeedback({
        kind: "error",
        message:
          "No se pudo analizar el PDF. Verifica que tenga texto seleccionable y el modelo esperado, o completa los campos manualmente.",
      });
    } finally {
      setIsExtractingPdf(false);
    }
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
        setInvoiceNumber("");
        setPeriod("");
        setAmount("");
        setIsPaid(false);
        setPdfExtractionFeedback(null);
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
  const isPaidError = fieldErrors.isPaid?.[0];
  const fileError = fieldErrors.file?.[0];
  const displayedFormError = formError ?? fieldErrors._form?.[0];
  const isFormBusy = isPending || isExtractingPdf;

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
          aria-busy={isFormBusy}
        >
          <FieldGroup className="gap-6">
            {displayedFormError && (
              <Alert variant="destructive">
                <AlertTitle>No se pudo registrar la factura</AlertTitle>
                <AlertDescription>{displayedFormError}</AlertDescription>
              </Alert>
            )}

            {pdfExtractionFeedback && (
              <Alert
                variant={
                  pdfExtractionFeedback.kind === "error"
                    ? "destructive"
                    : "default"
                }
              >
                <AlertTitle>
                  {pdfExtractionFeedback.kind === "success"
                    ? "Datos extraídos del PDF"
                    : pdfExtractionFeedback.kind === "warning"
                      ? "Revisa los datos del PDF"
                      : "No se pudieron extraer los datos"}
                </AlertTitle>
                <AlertDescription>
                  {pdfExtractionFeedback.message}
                </AlertDescription>
              </Alert>
            )}

            {createdInvoice && (
              <Alert>
                <AlertTitle>Factura registrada</AlertTitle>
                <AlertDescription>
                  Factura {createdInvoice.invoiceNumber} del período{" "}
                  {createdInvoice.period.slice(0, 7)} asociada al socio{" "}
                  {createdMemberNumber ?? createdInvoice.memberId}. Monto:{" "}
                  {formatAmount(createdInvoice.amount)}. Estado:{" "}
                  {createdInvoice.isPaid ? "Pagada" : "Pendiente"}.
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
                disabled={isFormBusy}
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
                canSearchMembers &&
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
                canSearchMembers &&
                !memberSearchQuery.isFetching &&
                memberSearchQuery.data?.length === 0 && (
                  <p className="text-sm text-muted-foreground" role="status">
                    No se encontraron socios con esos datos.
                  </p>
                )}
              {!selectedMember &&
                !isDebouncing &&
                canSearchMembers &&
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
                        disabled={isFormBusy}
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
                  value={invoiceNumber}
                  disabled={isFormBusy}
                  aria-invalid={Boolean(invoiceNumberError)}
                  onChange={(event) => {
                    setInvoiceNumber(event.currentTarget.value);
                    clearFieldError("invoiceNumber");
                  }}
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
                  value={period}
                  disabled={isFormBusy}
                  aria-invalid={Boolean(periodError)}
                  onChange={(event) => {
                    setPeriod(event.currentTarget.value);
                    clearFieldError("period");
                  }}
                />
                <FieldDescription>Se acepta cualquier mes.</FieldDescription>
                <FieldError>{periodError}</FieldError>
              </Field>

              <Field data-invalid={Boolean(fieldErrors.amount?.length)}>
                <FieldLabel htmlFor="create-invoice-amount">Monto</FieldLabel>
                <Input
                  id="create-invoice-amount"
                  name="amount"
                  type="number"
                  min="0.01"
                  max="9999999999.99"
                  step="0.01"
                  required
                  value={amount}
                  disabled={isFormBusy}
                  aria-invalid={Boolean(fieldErrors.amount?.length)}
                  onChange={(event) => {
                    setAmount(event.currentTarget.value);
                    clearFieldError("amount");
                  }}
                />
                <FieldDescription>Importe en pesos argentinos.</FieldDescription>
                <FieldError>{fieldErrors.amount?.[0]}</FieldError>
              </Field>

              <Field data-invalid={Boolean(isPaidError)}>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex flex-col gap-1">
                    <FieldLabel htmlFor="create-invoice-payment-status">
                      Estado de pago
                    </FieldLabel>
                    <FieldDescription>
                      {isPaid
                        ? "La factura se registrará como pagada."
                        : "La factura se registrará como pendiente."}
                    </FieldDescription>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-sm">
                      {isPaid ? "Pagada" : "Pendiente"}
                    </span>
                    <Switch
                      id="create-invoice-payment-status"
                      checked={isPaid}
                      disabled={isFormBusy}
                      aria-invalid={Boolean(isPaidError)}
                      onCheckedChange={(checked) => {
                        setIsPaid(checked);
                        clearFieldError("isPaid");
                      }}
                    />
                  </div>
                </div>
                <input
                  type="hidden"
                  name="isPaid"
                  value={isPaid ? "true" : "false"}
                />
                <FieldDescription>
                  Puedes cambiarlo luego desde Consultar facturas.
                </FieldDescription>
                <FieldError>{isPaidError}</FieldError>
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
                disabled={isFormBusy}
                aria-invalid={Boolean(fileError)}
                tabIndex={-1}
                className="sr-only"
                onChange={handleFileChange}
              />
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isFormBusy}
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
                {isExtractingPdf && (
                  <div
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                    role="status"
                  >
                    <Spinner />
                    Analizando el PDF...
                  </div>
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
        <Button type="submit" form="create-invoice-form" disabled={isFormBusy}>
          {isFormBusy ? (
            <>
              <Spinner data-icon="inline-start" />
              {isExtractingPdf ? "Analizando PDF..." : "Registrando factura..."}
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
