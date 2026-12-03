import { useState, useTransition, type SubmitEvent } from "react";
import { DownloadSimpleIcon } from "@phosphor-icons/react";
import { toast } from "sonner";

import { getAdminInvoiceDownloadUrlAction } from "@/actions/invoices/getAdminInvoiceDownloadUrl.action";
import { updateInvoicePaymentStatusAction } from "@/actions/invoices/updateInvoicePaymentStatus.action";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import type { AdminInvoiceDetails } from "@/core/types/invoices/adminInvoice.types";

function formatAmount(amount: number | null) {
  if (amount === null) return "No informado";

  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
  }).format(amount);
}

function formatPeriod(period: string) {
  return new Intl.DateTimeFormat("es-AR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${period}T00:00:00Z`));
}

export function InvoiceDetails({
  invoice,
  onPaymentStatusUpdated,
}: {
  invoice: AdminInvoiceDetails;
  onPaymentStatusUpdated: (isPaid: boolean) => void;
}) {
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [isDownloading, startDownloadTransition] = useTransition();
  const [isPaid, setIsPaid] = useState(invoice.isPaid);
  const [paymentStatusError, setPaymentStatusError] = useState<string | null>(
    null,
  );
  const [isUpdatingPaymentStatus, startPaymentStatusTransition] =
    useTransition();

  function handleDownload() {
    setDownloadError(null);
    startDownloadTransition(async () => {
      try {
        const result = await getAdminInvoiceDownloadUrlAction(invoice.invoiceId);
        if (!result.ok) {
          setDownloadError(result.error.message);
          return;
        }

        window.location.assign(result.data.url);
      } catch (error) {
        console.error("InvoiceDetails download failed", {
          errorName: error instanceof Error ? error.name : "UnknownError",
        });
        setDownloadError(
          "No se pudo preparar la descarga. Inténtalo nuevamente.",
        );
      }
    });
  }

  function handlePaymentStatusSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setPaymentStatusError(null);
    startPaymentStatusTransition(async () => {
      try {
        const result = await updateInvoicePaymentStatusAction(
          invoice.invoiceId,
          isPaid,
        );
        if (!result.ok) {
          setPaymentStatusError(result.error.message);
          return;
        }

        setIsPaid(result.data.isPaid);
        onPaymentStatusUpdated(result.data.isPaid);
        toast.success(
          `Estado actualizado: ${result.data.isPaid ? "Pagada" : "Pendiente"}.`,
        );
      } catch (error) {
        console.error("InvoiceDetails payment status update failed", {
          errorName: error instanceof Error ? error.name : "UnknownError",
        });
        setPaymentStatusError(
          "No se pudo actualizar el estado. Inténtalo nuevamente.",
        );
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Detalle de la factura</CardTitle>
        <CardDescription>Factura {invoice.invoiceNumber}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <dl className="grid gap-x-4 gap-y-3 text-sm sm:grid-cols-[10rem_1fr]">
          <dt className="text-muted-foreground">Número de socio</dt>
          <dd className="font-medium">{invoice.memberNumber}</dd>
          <dt className="text-muted-foreground">Documento</dt>
          <dd>{invoice.documentNumber}</dd>
          <dt className="text-muted-foreground">Período</dt>
          <dd>{formatPeriod(invoice.period)}</dd>
          <dt className="text-muted-foreground">Monto</dt>
          <dd>{formatAmount(invoice.amount)}</dd>
          <dt className="text-muted-foreground">Estado</dt>
          <dd>
            <Badge variant={invoice.isPaid ? "success" : "warning"}>
              {invoice.isPaid ? "Pagada" : "Pendiente"}
            </Badge>
          </dd>
        </dl>

        <form
          className="flex flex-col gap-3"
          onSubmit={handlePaymentStatusSubmit}
        >
          <FieldGroup className="max-w-3xl sm:flex-row sm:items-end">
            <Field className="flex-1">
              <FieldLabel htmlFor="invoice-payment-status">
                Estado de pago
              </FieldLabel>
              <div className="flex items-center gap-3">
                <Switch
                  id="invoice-payment-status"
                  checked={isPaid}
                  disabled={isUpdatingPaymentStatus}
                  aria-label="Cambiar estado de pago"
                  onCheckedChange={(checked) => {
                    setIsPaid(checked);
                    setPaymentStatusError(null);
                  }}
                />
                <span className="text-sm text-muted-foreground">
                  {isPaid ? "Pagada" : "Pendiente"}
                </span>
              </div>
            </Field>
            <Button
              type="submit"
              disabled={isUpdatingPaymentStatus || isPaid === invoice.isPaid}
            >
              {isUpdatingPaymentStatus ? (
                <>
                  <Spinner data-icon="inline-start" />
                  Guardando...
                </>
              ) : (
                "Guardar estado"
              )}
            </Button>
          </FieldGroup>
          {paymentStatusError && (
            <Alert variant="destructive">
              <AlertDescription>{paymentStatusError}</AlertDescription>
            </Alert>
          )}
        </form>

        {downloadError && (
          <Alert variant="destructive">
            <AlertTitle>No se pudo descargar la factura</AlertTitle>
            <AlertDescription>{downloadError}</AlertDescription>
          </Alert>
        )}

        <Button
          type="button"
          className="self-start"
          disabled={isDownloading}
          onClick={handleDownload}
        >
          {isDownloading ? (
            <>
              <Spinner data-icon="inline-start" />
              Preparando descarga...
            </>
          ) : (
            <>
              <DownloadSimpleIcon data-icon="inline-start" />
              Descargar factura
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
