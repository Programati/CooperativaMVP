"use client";

import { useState, useTransition } from "react";
import { DownloadSimpleIcon } from "@phosphor-icons/react";

import { downloadMemberInvoiceAction } from "@/actions/invoices/downloadMemberInvoice.action";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

type MemberInvoiceDownloadButtonProps = {
  invoiceId: string;
};

export function MemberInvoiceDownloadButton({
  invoiceId,
}: MemberInvoiceDownloadButtonProps) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleDownload() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await downloadMemberInvoiceAction(invoiceId);
        if (!result.ok) {
          setError(result.error.message);
          return;
        }

        const link = document.createElement("a");
        link.href = result.data.url;
        link.rel = "noreferrer";
        document.body.append(link);
        link.click();
        link.remove();
      } catch (error) {
        console.error("MemberInvoiceDownloadButton failed", {
          errorName: error instanceof Error ? error.name : "UnknownError",
        });
        setError("No se pudo preparar la descarga. Inténtalo nuevamente.");
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={isPending}
        onClick={handleDownload}
      >
        {isPending ? (
          <>
            <Spinner data-icon="inline-start" />
            Preparando...
          </>
        ) : (
          <>
            <DownloadSimpleIcon data-icon="inline-start" weight="regular" />
            Descargar PDF
          </>
        )}
      </Button>
      {error && (
        <span className="max-w-48 text-right text-xs text-destructive" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
