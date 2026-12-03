"use client";

import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { extractInvoicePdfAction } from "@/actions/invoices/extractInvoicePdf.action";
import { invoiceMemberSearchQueryOptions } from "@/features/admin/invoices/queries";
import type { InvoiceMemberSearchResult } from "@/core/types/invoices/searchInvoiceMembers.types";

type PdfExtractionFeedback = {
  kind: "success" | "warning" | "error";
  message: string;
} | null;

export function usePdfExtraction(viewerId: string) {
  const queryClient = useQueryClient();
  const [isExtracting, setIsExtracting] = useState(false);
  const [feedback, setFeedback] = useState<PdfExtractionFeedback>(null);

  const extract = useCallback(
    async (file: File): Promise<{
      invoiceNumber: string;
      period: string;
      amount: string;
      memberNumber: string;
      documentNumber: string;
      matchedMember: InvoiceMemberSearchResult | null;
    } | null> => {
      setIsExtracting(true);
      setFeedback(null);

      try {
        const extractionFormData = new FormData();
        extractionFormData.set("file", file);
        const result = await extractInvoicePdfAction(extractionFormData);

        if (!result.ok) {
          setFeedback({
            kind: "error",
            message:
              result.error.fieldErrors?.file?.[0] ?? result.error.message,
          });
          return null;
        }

        const extracted = result.data;

        if (extracted.memberNumber.length < 2) {
          setFeedback({
            kind: "warning",
            message:
              "Se extrajeron los datos, pero el número de socio es demasiado corto para verificarlo automáticamente. Selecciona el socio y confirma el documento.",
          });
          return {
            invoiceNumber: extracted.invoiceNumber,
            period: extracted.period,
            amount: extracted.amount,
            memberNumber: extracted.memberNumber,
            documentNumber: extracted.documentNumber,
            matchedMember: null,
          };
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
            setFeedback({
              kind: "success",
              message: `Datos extraídos. Se verificó el socio ${extracted.memberNumber} y el documento ${extracted.documentNumber}; revisa los campos antes de registrar.`,
            });
            return {
              invoiceNumber: extracted.invoiceNumber,
              period: extracted.period,
              amount: extracted.amount,
              memberNumber: extracted.memberNumber,
              documentNumber: extracted.documentNumber,
              matchedMember,
            };
          }

          setFeedback({
            kind: "warning",
            message: `Se extrajeron los datos, pero no se encontró una coincidencia exacta para el socio ${extracted.memberNumber} y el documento ${extracted.documentNumber}. Selecciona el socio correcto manualmente.`,
          });
        } catch (error) {
          console.error("CreateInvoiceForm member verification failed", {
            errorName: error instanceof Error ? error.name : "UnknownError",
          });
          setFeedback({
            kind: "warning",
            message:
              "Se extrajeron los datos, pero no se pudo verificar el socio automáticamente. Selecciónalo en la búsqueda y confirma el documento.",
          });
        }

        return {
          invoiceNumber: extracted.invoiceNumber,
          period: extracted.period,
          amount: extracted.amount,
          memberNumber: extracted.memberNumber,
          documentNumber: extracted.documentNumber,
          matchedMember: null,
        };
      } catch (error) {
        console.error("CreateInvoiceForm PDF extraction failed", {
          errorName: error instanceof Error ? error.name : "UnknownError",
        });
        setFeedback({
          kind: "error",
          message:
            "No se pudo analizar el PDF. Verifica que tenga texto seleccionable y el modelo esperado, o completa los campos manualmente.",
        });
        return null;
      } finally {
        setIsExtracting(false);
      }
    },
    [queryClient, viewerId],
  );

  return { extract, isExtracting, feedback, setFeedback };
}