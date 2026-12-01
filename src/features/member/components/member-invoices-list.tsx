"use client";

import { ReceiptIcon } from "@phosphor-icons/react/dist/ssr";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { MemberInvoiceDownloadButton } from "@/features/member/components/member-invoice-download-button";
import { useMemberInvoices } from "@/features/member/queries";

type MemberInvoicesListProps = {
  viewerId: string;
};

function formatPeriod(period: string) {
  return new Intl.DateTimeFormat("es-AR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${period}T00:00:00Z`));
}

function formatAmount(amount: number | null) {
  if (amount === null) return "No informado";

  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
  }).format(amount);
}

export function MemberInvoicesList({ viewerId }: MemberInvoicesListProps) {
  const invoicesQuery = useMemberInvoices(viewerId);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <ReceiptIcon
            aria-hidden="true"
            className="size-5 text-muted-foreground"
            weight="regular"
          />
          <CardTitle>Historial de facturas</CardTitle>
        </div>
        <CardDescription>
          Solo puedes consultar las facturas asociadas a tu número de socio.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {invoicesQuery.isPending ? (
          <div className="flex flex-col gap-3 py-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : invoicesQuery.isError || !invoicesQuery.data ? (
          <Alert variant="destructive">
            <AlertTitle>No se pudieron cargar tus facturas</AlertTitle>
            <AlertDescription>
              {invoicesQuery.error?.message ??
                "Inténtalo nuevamente más tarde. Si el problema continúa, contacta a la administración."}
            </AlertDescription>
          </Alert>
        ) : !invoicesQuery.data.hasMembership ? (
          <Alert>
            <AlertTitle>No encontramos una membresía activa</AlertTitle>
            <AlertDescription>
              No es posible consultar facturas para esta cuenta. Contacta a la
              administración de la cooperativa.
            </AlertDescription>
          </Alert>
        ) : invoicesQuery.data.invoices.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">
            Todavía no hay facturas disponibles para tu cuenta.
          </p>
        ) : (
          <Table className="min-w-[46rem] text-sm">
            <TableHeader>
              <TableRow>
                <TableHead scope="col" className="px-3">
                  Período
                </TableHead>
                <TableHead scope="col" className="px-3">
                  Número de factura
                </TableHead>
                <TableHead scope="col" className="px-3 text-right">
                  Monto
                </TableHead>
                <TableHead scope="col" className="px-3 text-center">
                  Estado
                </TableHead>
                <TableHead scope="col" className="px-3 text-right">
                  Archivo
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoicesQuery.data.invoices.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell className="px-3 py-4 capitalize">
                    {formatPeriod(invoice.period)}
                  </TableCell>
                  <TableCell className="px-3 py-4 font-medium">
                    {invoice.invoice_number}
                  </TableCell>
                  <TableCell className="px-3 py-4 text-right">
                    {formatAmount(invoice.amount)}
                  </TableCell>
                  <TableCell className="px-3 py-4 text-center">
                    <Badge variant={invoice.is_paid ? "success" : "warning"}>
                      {invoice.is_paid ? "Pagada" : "Pendiente"}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-3 py-4 text-right">
                    <MemberInvoiceDownloadButton invoiceId={invoice.id} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
