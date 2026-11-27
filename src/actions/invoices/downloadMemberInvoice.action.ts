"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

const invoiceIdSchema = z.string().uuid();

export async function downloadMemberInvoiceAction(formData: FormData) {
  const parsedInvoiceId = invoiceIdSchema.safeParse(formData.get("invoiceId"));
  if (!parsedInvoiceId.success) {
    redirect("/portal/invoices?download=unavailable");
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    console.error("downloadMemberInvoiceAction auth lookup failed", {
      errorCode: authError.code,
    });
    redirect("/portal/invoices?download=error");
  }
  if (!user) redirect("/login");

  const { data: invoice, error: invoiceError } = await supabase
    .from("invoices")
    .select("file_path")
    .eq("id", parsedInvoiceId.data)
    .maybeSingle();

  if (invoiceError) {
    console.error("downloadMemberInvoiceAction invoice lookup failed", {
      errorCode: invoiceError.code,
    });
    redirect("/portal/invoices?download=error");
  }
  if (!invoice) redirect("/portal/invoices?download=unavailable");

  const { data: signedFile, error: signedUrlError } = await supabase.storage
    .from("invoices")
    .createSignedUrl(invoice.file_path, 60, { download: true });

  if (signedUrlError || !signedFile?.signedUrl) {
    console.error("downloadMemberInvoiceAction signed URL failed", {
      errorName: signedUrlError?.name ?? "UnknownError",
    });
    redirect("/portal/invoices?download=error");
  }

  redirect(signedFile.signedUrl);
}
