import {
  FormatError,
  InvalidPDFException,
  PDFParse,
  PasswordException,
  UnknownErrorException,
} from "pdf-parse";
import { getData } from "pdf-parse/worker";

import { extractedInvoicePdfSchema } from "@/core/schemas/invoices/extractedInvoicePdf.schema";
import type { ExtractedInvoicePdfData } from "@/core/types/invoices/extractedInvoicePdf.types";

PDFParse.setWorker(getData());

export class InvoicePdfExtractionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvoicePdfExtractionError";
  }
}

function normalizeAmount(value: string) {
  const amount = value.replace(/\s/g, "");
  const hasComma = amount.includes(",");
  const hasDot = amount.includes(".");
  let normalized: string;

  if (hasComma && hasDot) {
    const decimalSeparator =
      amount.lastIndexOf(",") > amount.lastIndexOf(".") ? "," : ".";
    const thousandsSeparator = decimalSeparator === "," ? "." : ",";
    normalized = amount
      .split(thousandsSeparator)
      .join("")
      .replace(decimalSeparator, ".");
  } else if (hasComma && /,\d{1,2}$/.test(amount)) {
    normalized = amount.replace(",", ".");
  } else if (hasDot && /^\d{1,3}(?:\.\d{3})+$/.test(amount)) {
    normalized = amount.replace(/\./g, "");
  } else if (hasComma) {
    normalized = amount.replace(/,/g, "");
  } else {
    normalized = amount;
  }

  if (!/^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/.test(normalized)) {
    return null;
  }

  const [whole, fraction = ""] = normalized.split(".");
  const canonical = `${whole}.${fraction.padEnd(2, "0")}`;
  return Number(canonical) > 0 ? canonical : null;
}

export function parseInvoicePdfText(
  text: string,
): ExtractedInvoicePdfData | null {
  const normalizedText = text
    .normalize("NFC")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const memberNumber = normalizedText.match(
    /Socio\s*N\s*[°º]\s*:\s*(.*?)\s+Documento\s*:/i,
  )?.[1];
  const documentNumber = normalizedText.match(
    /Documento\s*:\s*(.*?)\s+Factura\s*:/i,
  )?.[1];
  const invoiceNumber = normalizedText.match(
    /Factura\s*:\s*(.*?)\s+Periodo\s*:/i,
  )?.[1];
  const period = normalizedText.match(
    /Periodo\s*:\s*(.*?)\s+Monto\s*:/i,
  )?.[1];
  const rawAmount = normalizedText.match(
    /Monto\s*:\s*(?:ARS\s*)?\$?\s*([0-9][0-9.,]*)/i,
  )?.[1];
  const amount = rawAmount ? normalizeAmount(rawAmount) : null;

  if (
    !memberNumber ||
    !documentNumber ||
    !invoiceNumber ||
    !period ||
    !amount
  ) {
    return null;
  }

  const parsed = extractedInvoicePdfSchema.safeParse({
    memberNumber,
    documentNumber,
    invoiceNumber,
    period,
    amount,
  });

  return parsed.success ? parsed.data : null;
}

export async function extractInvoicePdfData(
  file: File,
): Promise<ExtractedInvoicePdfData> {
  const parser = new PDFParse({
    data: new Uint8Array(await file.arrayBuffer()),
  });

  try {
    const result = await parser.getText({ first: 1 });
    const extracted = parseInvoicePdfText(result.text);

    if (!extracted) {
      throw new InvoicePdfExtractionError(
        "No encontramos todos los campos del modelo en la primera página del PDF.",
      );
    }

    return extracted;
  } catch (error) {
    if (
      error instanceof InvoicePdfExtractionError ||
      error instanceof InvalidPDFException ||
      error instanceof FormatError ||
      error instanceof PasswordException ||
      error instanceof UnknownErrorException
    ) {
      throw new InvoicePdfExtractionError(
        "No se pudo leer el PDF o no contiene texto seleccionable con el modelo esperado.",
      );
    }

    throw error;
  } finally {
    await parser.destroy();
  }
}
