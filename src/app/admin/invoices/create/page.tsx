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
import { CreateInvoiceForm } from "@/features/admin/components/create-invoice-form";
import { createClient } from "@/lib/supabase/server";

function InvoiceCreationError({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Alert variant="destructive">
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
    </Alert>
  );
}

export default function CreateInvoicePage() {
  return (
    <div className="mx-auto flex min-w-0 w-full max-w-5xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Registrar factura
        </h1>
      </header>

      <Suspense fallback={<InvoiceCreationFallback />}>
        <CreateInvoicePageContent />
      </Suspense>
    </div>
  );
}

async function CreateInvoicePageContent() {
  const currentUser = await getCurrentUser();

  if (!currentUser.ok) {
    if (currentUser.code === "UNAUTHORIZED") redirect("/login");
    if (currentUser.code === "FORBIDDEN") redirect("/");
    return (
      <InvoiceCreationError
        title="No se pudo validar la sesión"
        description="Inténtalo nuevamente más tarde."
      />
    );
  }

  if (currentUser.data.mustChangePassword) redirect("/cambiar-contrasena");

  const supabase = await createClient();
  const { data: canManageInvoices, error: permissionError } =
    await supabase.rpc("has_permission", { p_code: "invoices.manage" });

  if (permissionError) {
    console.error("CreateInvoicePage permission lookup failed", {
      errorCode: permissionError.code,
    });
    return (
      <InvoiceCreationError
        title="No se pudo validar el permiso"
        description="Inténtalo nuevamente más tarde."
      />
    );
  }

  if (!canManageInvoices) {
    return (
      <InvoiceCreationError
        title="Acceso denegado"
        description="No tienes permiso para registrar facturas."
      />
    );
  }

  return <CreateInvoiceForm viewerId={currentUser.data.id} />;
}

function InvoiceCreationFallback() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Datos de la factura</CardTitle>
        <CardDescription>Validando la sesión y el permiso...</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <Skeleton className="h-20 w-full max-w-2xl" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
        <Skeleton className="h-16 w-full max-w-2xl" />
        <div className="flex justify-end">
          <Skeleton className="h-10 w-40" />
        </div>
      </CardContent>
    </Card>
  );
}
