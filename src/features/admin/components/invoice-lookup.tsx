"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { deleteInvoiceAction } from "@/actions/invoices/deleteInvoice.action";
import type { ActionResult } from "@/core/types/action-result";
import type { AdminInvoiceDetails } from "@/core/types/invoices/adminInvoice.types";
import {
  adminInvoiceQueryKeys,
  useAdminInvoiceByNumber,
} from "@/features/admin/invoices/queries";
import { useResetFormStateOnNavigation } from "@/hooks/use-reset-form-state-on-navigation";
import { InvoiceDeleteDialog } from "@/features/admin/invoices/components/invoice-lookup/invoice-delete-dialog";
import { InvoiceLookupFeedback } from "@/features/admin/invoices/components/invoice-lookup/invoice-lookup-feedback";
import { InvoiceLookupForm } from "@/features/admin/invoices/components/invoice-lookup/invoice-lookup-form";
import { InvoiceDetails } from "@/features/admin/invoices/components/invoice-lookup/invoice-details";

type InvoiceLookupProps = {
  viewerId: string;
};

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
      <InvoiceLookupForm
        invoiceNumber={invoiceNumber}
        searchError={searchError}
        isFetching={invoiceQuery.isFetching}
        onInvoiceNumberChange={(value) => {
          setInvoiceNumber(value);
          setSubmittedNumber(null);
          setSearchError(null);
          setDeleteError(null);
        }}
        onSubmit={handleSearch}
      />

      <InvoiceLookupFeedback
        submittedNumber={submittedNumber}
        isFetching={invoiceQuery.isFetching}
        isError={invoiceQuery.isError}
        lookupError={invoiceLookupError}
      />

      {invoice && (
        <InvoiceDetails
          key={invoice.invoiceId}
          invoice={invoice}
          onPaymentStatusUpdated={handlePaymentStatusUpdated}
        />
      )}

      {invoice && (
        <InvoiceDeleteDialog
          invoiceNumber={invoice.invoiceNumber}
          error={deleteError}
          isOpen={isDeleteDialogOpen}
          isDeleting={isDeleting}
          onOpenChange={(open) => {
            if (!isDeleting) {
              setIsDeleteDialogOpen(open);
              if (!open) setDeleteError(null);
            }
          }}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}
