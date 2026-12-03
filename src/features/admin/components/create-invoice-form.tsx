"use client";

import { useEffect, useRef, useState, useTransition, type ChangeEvent, type SubmitEvent } from "react";
import { UploadSimpleIcon } from "@phosphor-icons/react";
import { toast } from "sonner";

import { createInvoiceAction } from "@/actions/invoices/createInvoice.action";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import type { FieldErrors } from "@/core/types/action-result";
import type { CreateInvoiceData } from "@/core/types/invoices/createInvoice.types";
import type { InvoiceMemberSearchResult } from "@/core/types/invoices/searchInvoiceMembers.types";
import { useInvoiceMemberSearch } from "@/features/admin/invoices/queries";
import { FileUploadField } from "@/features/admin/invoices/components/FileUploadField";
import { InvoiceFields } from "@/features/admin/invoices/components/InvoiceFields";
import { MemberSearchField } from "@/features/admin/invoices/components/MemberSearchField";
import { usePdfExtraction } from "@/features/admin/invoices/hooks/usePdfExtraction";
import { useResetFormStateOnNavigation } from "@/hooks/use-reset-form-state-on-navigation";
import { useFocusFirstInvalidField } from "@/hooks/use-focus-first-invalid-field";

type CreateInvoiceFormProps = { viewerId: string };

const SEARCH_DEBOUNCE_MS = 300;

function getMemberLabel(member: InvoiceMemberSearchResult) {
  return `Socio ${member.memberNumber} — ${member.lastName}, ${member.name} · Documento ${member.documentNumber}`;
}

function formatAmount(amount: number) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(amount);
}

export function CreateInvoiceForm({ viewerId }: CreateInvoiceFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formErrorRef = useRef<HTMLDivElement>(null);
  const [memberSearch, setMemberSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedMember, setSelectedMember] = useState<InvoiceMemberSearchResult | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [period, setPeriod] = useState("");
  const [amount, setAmount] = useState("");
  const [isPaid, setIsPaid] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  useFocusFirstInvalidField(formRef, Object.keys(fieldErrors).length > 0);
  const [formError, setFormError] = useState<string | null>(null);
  const [createdInvoice, setCreatedInvoice] = useState<CreateInvoiceData | null>(null);
  const [createdMemberNumber, setCreatedMemberNumber] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const { extract, isExtracting, feedback, setFeedback } = usePdfExtraction(viewerId);
  const isFormBusy = isPending || isExtracting;
  const memberSearchQuery = useInvoiceMemberSearch(viewerId, selectedMember ? "" : debouncedSearch.trim().toLowerCase());

  useResetFormStateOnNavigation(() => {
    setFieldErrors({});
    setFormError(null);
  });

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedSearch(memberSearch.trim()), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timeoutId);
  }, [memberSearch]);

  useEffect(() => {
    if (!formError) return;
    formErrorRef.current?.focus();
    formErrorRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [formError]);

  function clearFieldError(field: string) {
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError(null);
  }

  function clearForm() {
    formRef.current?.reset();
    if (fileInputRef.current) fileInputRef.current.value = "";
    setMemberSearch("");
    setDebouncedSearch("");
    setSelectedMember(null);
    setSelectedFile(null);
    setInvoiceNumber("");
    setPeriod("");
    setAmount("");
    setIsPaid(false);
    setFieldErrors({});
    setFormError(null);
    setCreatedInvoice(null);
    setCreatedMemberNumber(null);
    setFeedback(null);
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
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
    setFeedback(null);

    if (!file) return;
    const extracted = await extract(file);
    if (!extracted) return;

    setInvoiceNumber(extracted.invoiceNumber);
    setPeriod(extracted.period);
    setAmount(extracted.amount);
    setMemberSearch(extracted.memberNumber);
    setDebouncedSearch(extracted.memberNumber);
    if (extracted.matchedMember) {
      setSelectedMember(extracted.matchedMember);
      setMemberSearch(getMemberLabel(extracted.matchedMember));
      setDebouncedSearch("");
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
            if (Object.keys(errors).length === 0) setFormError(result.error.message);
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
        setFeedback(null);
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

  const displayedFormError = formError ?? fieldErrors._form?.[0];

  return (
    <Card className="min-w-0 w-full">
      <CardHeader>
        <CardTitle>Datos de la factura</CardTitle>
        <CardDescription>Selecciona un socio, indica el número y el período, y adjunta el PDF.</CardDescription>
      </CardHeader>
      <CardContent className="min-w-0">
        <form ref={formRef} id="create-invoice-form" onSubmit={handleSubmit} noValidate aria-busy={isFormBusy}>
          <FieldGroup className="gap-6">
            {feedback && (
              <Alert variant={feedback.kind === "error" ? "destructive" : "default"}>
                <AlertTitle>
                  {feedback.kind === "success" ? "Datos extraídos del PDF" : feedback.kind === "warning" ? "Revisa los datos del PDF" : "No se pudieron extraer los datos"}
                </AlertTitle>
                <AlertDescription>{feedback.message}</AlertDescription>
              </Alert>
            )}
            {createdInvoice && (
              <Alert>
                <AlertTitle>Factura registrada</AlertTitle>
                <AlertDescription>
                  Factura {createdInvoice.invoiceNumber} del período {createdInvoice.period.slice(0, 7)} asociada al socio {createdMemberNumber ?? createdInvoice.memberId}. Monto: {formatAmount(createdInvoice.amount)}. Estado: {createdInvoice.isPaid ? "Pagada" : "Pendiente"}.
                </AlertDescription>
              </Alert>
            )}
            <MemberSearchField
              memberSearch={memberSearch}
              debouncedSearch={debouncedSearch}
              selectedMember={selectedMember}
              isFormBusy={isFormBusy}
              memberSearchQuery={memberSearchQuery}
              memberError={fieldErrors.memberId?.[0]}
              onSearchChange={setMemberSearch}
              onSelectMember={(member) => {
                setSelectedMember(member);
                if (member) setMemberSearch(getMemberLabel(member));
                clearFieldError("memberId");
              }}
              onClearFieldError={clearFieldError}
              getMemberLabel={getMemberLabel}
            />
            <InvoiceFields
              invoiceNumber={invoiceNumber}
              period={period}
              amount={amount}
              isPaid={isPaid}
              isFormBusy={isFormBusy}
              fieldErrors={fieldErrors}
              onInvoiceNumberChange={setInvoiceNumber}
              onPeriodChange={setPeriod}
              onAmountChange={setAmount}
              onIsPaidChange={setIsPaid}
              onClearFieldError={clearFieldError}
            />
            <FileUploadField
              selectedFile={selectedFile}
              isFormBusy={isFormBusy}
              isExtractingPdf={isExtracting}
              fieldErrors={fieldErrors}
              fileInputRef={fileInputRef}
              onFileChange={handleFileChange}
              onClickSelectFile={() => fileInputRef.current?.click()}
            />
            {displayedFormError && (
              <Alert
                ref={formErrorRef}
                id="invoice-form-error"
                tabIndex={-1}
                variant="destructive"
              >
                <AlertTitle>No se pudo registrar la factura</AlertTitle>
                <AlertDescription>{displayedFormError}</AlertDescription>
              </Alert>
            )}
          </FieldGroup>
        </form>
      </CardContent>
      <CardFooter className="flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={clearForm} disabled={isFormBusy}>
          Limpiar formulario
        </Button>
        <Button type="submit" form="create-invoice-form" className="w-full sm:w-auto" disabled={isFormBusy}>
          {isFormBusy ? <><Spinner data-icon="inline-start" />{isExtracting ? "Analizando PDF..." : "Registrando factura..."}</> : <><UploadSimpleIcon data-icon="inline-start" />Registrar factura</>}
        </Button>
      </CardFooter>
    </Card>
  );
}
