import { useEffect, useRef } from "react";
import type { SubmitEvent } from "react";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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

type InvoiceLookupFormProps = {
  invoiceNumber: string;
  searchError: string | null;
  isFetching: boolean;
  onInvoiceNumberChange: (value: string) => void;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
};

export function InvoiceLookupForm({
  invoiceNumber,
  searchError,
  isFetching,
  onInvoiceNumberChange,
  onSubmit,
}: InvoiceLookupFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!searchError) return;
    const frame = requestAnimationFrame(() => formRef.current?.querySelector<HTMLInputElement>("[aria-invalid='true']")?.focus());
    return () => cancelAnimationFrame(frame);
  }, [searchError]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Buscar factura</CardTitle>
        <CardDescription>
          Ingresa el número exacto de la factura para consultar sus datos.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form ref={formRef} onSubmit={onSubmit} noValidate>
          <FieldGroup className="max-w-3xl sm:flex-row sm:items-end">
            <Field data-invalid={Boolean(searchError)} className="flex-1">
              <FieldLabel htmlFor="invoice-lookup-number">
                Número de factura
              </FieldLabel>
              <Input
                id="invoice-lookup-number"
                name="invoiceNumber"
                type="search"
                autoComplete="off"
                maxLength={50}
                required
                value={invoiceNumber}
                aria-invalid={Boolean(searchError)}
                onChange={(event) =>
                  onInvoiceNumberChange(event.currentTarget.value)
                }
              />
              <FieldDescription>
                La búsqueda se realiza únicamente al enviar este formulario.
              </FieldDescription>
              <FieldError>{searchError}</FieldError>
            </Field>
            <Button type="submit" disabled={isFetching}>
              {isFetching ? (
                <>
                  <Spinner data-icon="inline-start" />
                  Buscando...
                </>
              ) : (
                <>
                  <MagnifyingGlassIcon data-icon="inline-start" />
                  Buscar factura
                </>
              )}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
