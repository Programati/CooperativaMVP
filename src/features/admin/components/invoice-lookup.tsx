"use client";

import {
  useState,
  useTransition,
  type SubmitEvent,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  DownloadSimpleIcon,
  MagnifyingGlassIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";

import { deleteInvoiceAction } from "@/actions/invoices/deleteInvoice.action";
import { getAdminInvoiceDownloadUrlAction } from "@/actions/invoices/getAdminInvoiceDownloadUrl.action";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import { Switch } from "@/components/ui/switch";
import type { ActionResult } from "@/core/types/action-result";
import type { AdminInvoiceDetails } from "@/core/types/invoices/adminInvoice.types";
import {
  adminInvoiceQueryKeys,
  useAdminInvoiceByNumber,
} from "@/features/admin/invoices/queries";
import { useResetFormStateOnNavigation } from "@/hooks/use-reset-form-state-on-navigation";
import { updateInvoicePaymentStatusAction } from "@/actions/invoices/updateInvoicePaymentStatus.action";

type InvoiceLookupProps = {
  viewerId: string;
};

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

export function InvoiceLookup({ viewerId }: InvoiceLookupProps) {
  const queryClient = useQueryClient();
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [submittedNumber, setSubmittedNumber] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, startDeleteTransition] = useTransition();

  useResetFormStateOnNavigation(() => {
    queryClient.removeQueries({
      queryKey: adminInvoiceQueryKeys.invoiceByNumberRoot(viewerId),
    });
    setInvoiceNumber("");
    setSubmittedNumber(null);
    setSearchError(null);
    setDeleteError(null);
    setIsDeleteDialogOpen(false);
  });

  const invoiceQuery = useAdminInvoiceByNumber(viewerId, submittedNumber);
  const invoice =
    !invoiceQuery.isFetching &&
    !invoiceQuery.isError &&
    invoiceQuery.data?.ok === true
      ? invoiceQuery.data.data
      : null;

  function handlePaymentStatusUpdated(isPaid: boolean) {
    if (!invoice) return;

    queryClient.setQueryData<ActionResult<AdminInvoiceDetails>>(
      adminInvoiceQueryKeys.invoiceByNumber(
        viewerId,
        invoice.invoiceNumber,
      ),
      (current) =>
        current?.ok
          ? { ...current, data: { ...current.data, isPaid } }
          : current,
    );
  }

  function handleSearch(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearchError(null);
    setDeleteError(null);

    const normalizedNumber = invoiceNumber.trim();
    if (!normalizedNumber) {
      setSearchError("Ingresa el número de factura.");
      setSubmittedNumber(null);
      return;
    }

    if (normalizedNumber === submittedNumber) {
      void invoiceQuery.refetch();
      return;
    }

    setSubmittedNumber(normalizedNumber);
  }

  function handleDelete() {
    if (!invoice) return;

    setDeleteError(null);
    startDeleteTransition(async () => {
      try {
        const result = await deleteInvoiceAction(invoice.invoiceId);
        if (!result.ok) {
          setDeleteError(result.error.message);
          return;
        }

        queryClient.removeQueries({
          queryKey: adminInvoiceQueryKeys.invoiceByNumber(
            viewerId,
            invoice.invoiceNumber,
          ),
          exact: true,
        });
        setSubmittedNumber(null);
        setIsDeleteDialogOpen(false);
        toast.success("La factura y su archivo se eliminaron correctamente.");
      } catch (error) {
        console.error("InvoiceLookup deletion failed", {
          errorName: error instanceof Error ? error.name : "UnknownError",
        });
        setDeleteError(
          "No se pudo eliminar la factura. Inténtalo nuevamente.",
        );
      }
    });
  }

  const lookupResult = invoiceQuery.data;
  const invoiceLookupError =
    lookupResult && !lookupResult.ok ? lookupResult.error : null;

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Buscar factura</CardTitle>
          <CardDescription>
            Ingresa el número exacto de la factura para consultar sus datos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} noValidate>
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
                  onChange={(event) => {
                    setInvoiceNumber(event.currentTarget.value);
                    setSubmittedNumber(null);
                    setSearchError(null);
                    setDeleteError(null);
                  }}
                />
                <FieldDescription>
                  La búsqueda se realiza únicamente al enviar este formulario.
                </FieldDescription>
                <FieldError>{searchError}</FieldError>
              </Field>
              <Button type="submit" disabled={invoiceQuery.isFetching}>
                {invoiceQuery.isFetching ? (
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

      {submittedNumber && invoiceQuery.isFetching && (
        <div
          className="flex items-center gap-2 text-sm text-muted-foreground"
          role="status"
        >
          <Spinner />
          Consultando factura...
        </div>
      )}

      {submittedNumber && invoiceQuery.isError && (
        <Alert variant="destructive">
          <AlertTitle>No se pudo consultar la factura</AlertTitle>
          <AlertDescription>
            No se pudo completar la consulta. Inténtalo nuevamente.
          </AlertDescription>
        </Alert>
      )}

      {invoiceLookupError && !invoiceQuery.isFetching && (
        <Alert
          variant={
            invoiceLookupError.code === "NOT_FOUND"
              ? "default"
              : "destructive"
          }
        >
          <AlertTitle>
            {invoiceLookupError.code === "NOT_FOUND"
              ? "Factura no encontrada"
              : "No se pudo consultar la factura"}
          </AlertTitle>
          <AlertDescription>
            {invoiceLookupError.code === "NOT_FOUND"
              ? `No existe una factura con el número ${submittedNumber}.`
              : invoiceLookupError.message}
          </AlertDescription>
        </Alert>
      )}

      {invoice && (
        <InvoiceDetails
          key={invoice.invoiceId}
          invoice={invoice}
          onPaymentStatusUpdated={handlePaymentStatusUpdated}
        />
      )}

      {invoice && (
        <AlertDialog
          open={isDeleteDialogOpen}
          onOpenChange={(open) => {
            if (!isDeleting) {
              setIsDeleteDialogOpen(open);
              if (!open) setDeleteError(null);
            }
          }}
        >
          <Alert variant="destructive">
            <AlertTitle>Precaución: eliminar factura</AlertTitle>
            <AlertDescription className="flex flex-col items-start gap-3">
              <span>
                Se eliminarán permanentemente la factura{" "}
                <strong>{invoice.invoiceNumber}</strong> y su PDF. Esta acción
                no se puede deshacer.
              </span>
              <Button
                type="button"
                variant="destructive"
                disabled={isDeleting}
                onClick={() => setIsDeleteDialogOpen(true)}
              >
                <TrashIcon data-icon="inline-start" />
                Eliminar factura
              </Button>
            </AlertDescription>
          </Alert>

          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Eliminar esta factura?</AlertDialogTitle>
              <AlertDialogDescription>
                Se eliminarán la factura {invoice.invoiceNumber} y su archivo
                PDF del almacenamiento privado. No podrás recuperar estos
                datos.
              </AlertDialogDescription>
            </AlertDialogHeader>

            {deleteError && (
              <Alert variant="destructive">
                <AlertDescription>{deleteError}</AlertDescription>
              </Alert>
            )}

            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction
                type="button"
                variant="destructive"
                disabled={isDeleting}
                onClick={handleDelete}
              >
                {isDeleting ? (
                  <>
                    <Spinner data-icon="inline-start" />
                    Eliminando...
                  </>
                ) : (
                  <>
                    <TrashIcon data-icon="inline-start" />
                    Confirmar eliminación
                  </>
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}

function InvoiceDetails({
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
        <CardDescription>
          Factura {invoice.invoiceNumber}
        </CardDescription>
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
