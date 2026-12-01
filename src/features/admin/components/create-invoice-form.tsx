"use client";

import { useRef, useState, useTransition, type SubmitEvent } from "react";
import { UploadSimpleIcon } from "@phosphor-icons/react";

import { createInvoiceAction } from "@/actions/invoices/createInvoice.action";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import type { FieldErrors } from "@/core/types/action-result";
import type { CreateInvoiceData } from "@/core/types/invoices/createInvoice.types";
import type { InvoiceMemberOption } from "@/core/types/invoices/invoiceMemberOption.types";

type CreateInvoiceFormProps = {
  members: InvoiceMemberOption[];
};

export function CreateInvoiceForm({ members }: CreateInvoiceFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [memberId, setMemberId] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [createdInvoice, setCreatedInvoice] =
    useState<CreateInvoiceData | null>(null);
  const [isPending, startTransition] = useTransition();

  function clearFieldError(field: string) {
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError(null);
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);
    setCreatedInvoice(null);

    const formData = new FormData(event.currentTarget);
    formData.set("memberId", memberId);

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
        setMemberId("");
        formRef.current?.reset();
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
  const createdMember = createdInvoice
    ? members.find((member) => member.id === createdInvoice.memberId)
    : undefined;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Datos de la factura</CardTitle>
        <CardDescription>
          Selecciona un socio, indica el número y el período, y adjunta el PDF.
          El acceso del socio al portal sigue dependiendo de que su membresía
          esté activa.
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
                  {createdMember?.member_number ?? createdInvoice.memberId}.
                </AlertDescription>
              </Alert>
            )}

            <Field
              data-invalid={Boolean(memberError)}
              className="max-w-2xl"
            >
              <FieldLabel htmlFor="create-invoice-member">
                Socio
              </FieldLabel>
              <Select
                value={memberId || null}
                onValueChange={(value) => {
                  setMemberId(typeof value === "string" ? value : "");
                  clearFieldError("memberId");
                }}
                disabled={isPending}
              >
                <SelectTrigger
                  id="create-invoice-member"
                  aria-invalid={Boolean(memberError)}
                  className="w-full"
                >
                  <SelectValue placeholder="Selecciona un socio" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {members.map((member) => (
                      <SelectItem key={member.id} value={member.id}>
                        Socio {member.member_number}
                        {!member.is_active && " (inactivo)"}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldDescription>
                Se pueden registrar facturas para socios activos e inactivos.
                Los inactivos no acceden al portal mientras mantengan ese
                estado.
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
                <FieldLabel htmlFor="create-invoice-period">
                  Período
                </FieldLabel>
                <Input
                  id="create-invoice-period"
                  name="period"
                  type="month"
                  required
                  disabled={isPending}
                  aria-invalid={Boolean(periodError)}
                  onChange={() => clearFieldError("period")}
                />
                <FieldDescription>
                  Se acepta cualquier mes, incluso uno futuro.
                </FieldDescription>
                <FieldError>{periodError}</FieldError>
              </Field>
            </FieldGroup>

            <Field data-invalid={Boolean(fileError)} className="max-w-2xl">
              <FieldLabel htmlFor="create-invoice-file">
                Archivo PDF
              </FieldLabel>
              <Input
                id="create-invoice-file"
                name="file"
                type="file"
                accept="application/pdf,.pdf"
                required
                disabled={isPending}
                aria-invalid={Boolean(fileError)}
                onChange={() => clearFieldError("file")}
              />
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
        <Button
          type="submit"
          form="create-invoice-form"
          disabled={isPending || members.length === 0}
        >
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
