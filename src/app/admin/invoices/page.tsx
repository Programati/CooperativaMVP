import { Suspense } from "react";
import { redirect } from "next/navigation";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/core/services/auth/getCurrentUser.service";
import { InvoiceLookup } from "@/features/admin/components/invoice-lookup";
import { INVOICE_ACTIONS } from "@/features/admin/admin-navigation";
import { createClient } from "@/lib/supabase/server";

export default function InvoicesPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          {INVOICE_ACTIONS.list.label}
        </h1>
      </header>

      <Suspense fallback={<InvoiceLookupFallback />}>
        <InvoicesPageContent />
      </Suspense>
    </div>
  );
}

async function InvoicesPageContent() {
  const currentUser = await getCurrentUser();

  if (!currentUser.ok) {
    if (currentUser.code === "UNAUTHORIZED") redirect("/login");
    if (currentUser.code === "FORBIDDEN") redirect("/");
    return (
      <Alert variant="destructive">
        <AlertTitle>No se pudo validar la sesión</AlertTitle>
        <AlertDescription>Inténtalo nuevamente más tarde.</AlertDescription>
      </Alert>
    );
  }

  if (currentUser.data.mustChangePassword) redirect("/cambiar-contrasena");

  const supabase = await createClient();
  const { data: canManageInvoices, error: permissionError } =
    await supabase.rpc("has_permission", { p_code: "invoices.manage" });

  if (permissionError) {
    console.error("InvoicesPage permission lookup failed", {
      errorCode: permissionError.code,
    });
    return (
      <Alert variant="destructive">
        <AlertTitle>No se pudo validar el permiso</AlertTitle>
        <AlertDescription>Inténtalo nuevamente más tarde.</AlertDescription>
      </Alert>
    );
  }

  if (!canManageInvoices) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Acceso denegado</AlertTitle>
        <AlertDescription>
          No tienes permiso para consultar facturas.
        </AlertDescription>
      </Alert>
    );
  }

  return <InvoiceLookup viewerId={currentUser.data.id} />;
}

function InvoiceLookupFallback() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Buscar factura</CardTitle>
        <CardDescription>Validando la sesión y el permiso...</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Skeleton className="h-16 w-full max-w-2xl" />
        <Skeleton className="h-10 w-40" />
      </CardContent>
    </Card>
  );
}
