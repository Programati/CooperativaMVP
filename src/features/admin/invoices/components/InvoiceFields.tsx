"use client";

import { Switch } from "@/components/ui/switch";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { FieldErrors } from "@/core/types/action-result";

interface InvoiceFieldsProps {
  invoiceNumber: string;
  period: string;
  amount: string;
  isPaid: boolean;
  isFormBusy: boolean;
  fieldErrors: FieldErrors;
  onInvoiceNumberChange: (value: string) => void;
  onPeriodChange: (value: string) => void;
  onAmountChange: (value: string) => void;
  onIsPaidChange: (checked: boolean) => void;
  onClearFieldError: (field: string) => void;
}

export function InvoiceFields({
  invoiceNumber,
  period,
  amount,
  isPaid,
  isFormBusy,
  fieldErrors,
  onInvoiceNumberChange,
  onPeriodChange,
  onAmountChange,
  onIsPaidChange,
  onClearFieldError,
}: InvoiceFieldsProps) {
  const invoiceNumberError = fieldErrors.invoiceNumber?.[0];
  const periodError = fieldErrors.period?.[0];
  const isPaidError = fieldErrors.isPaid?.[0];

  return (
    <FieldGroup className="grid max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2">
      <Field data-invalid={Boolean(invoiceNumberError)}>
        <FieldLabel htmlFor="create-invoice-number">Número de factura</FieldLabel>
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
            onInvoiceNumberChange(event.currentTarget.value);
            onClearFieldError("invoiceNumber");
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
            onPeriodChange(event.currentTarget.value);
            onClearFieldError("period");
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
            onAmountChange(event.currentTarget.value);
            onClearFieldError("amount");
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
            <span className="text-sm">{isPaid ? "Pagada" : "Pendiente"}</span>
            <Switch
              id="create-invoice-payment-status"
              checked={isPaid}
              disabled={isFormBusy}
              aria-invalid={Boolean(isPaidError)}
              onCheckedChange={(checked) => {
                onIsPaidChange(checked);
                onClearFieldError("isPaid");
              }}
            />
          </div>
        </div>
        <input type="hidden" name="isPaid" value={isPaid ? "true" : "false"} />
        <FieldDescription>
          Puedes cambiarlo luego desde Consultar facturas.
        </FieldDescription>
        <FieldError>{isPaidError}</FieldError>
      </Field>
    </FieldGroup>
  );
}