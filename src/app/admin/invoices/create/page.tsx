import Link from "next/link";
import { redirect } from "next/navigation";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/core/services/auth/getCurrentUser.service";
import { getInvoiceMembers } from "@/core/services/invoices/getInvoiceMembers.service";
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
  return <CreateInvoicePageContent />;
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

  const membersResult = await getInvoiceMembers(supabase);
  if (!membersResult.ok) {
    return (
      <InvoiceCreationError
        title="No se pudieron cargar los socios"
        description={membersResult.error.message}
      />
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Registrar factura
        </h1>
        <p className="text-sm text-muted-foreground">
          Asocia un PDF al socio. El acceso desde el portal depende de que su
          membresía esté activa.
        </p>
      </header>

      {membersResult.data.length === 0 ? (
        <Alert>
          <AlertTitle>No hay socios registrados</AlertTitle>
          <AlertDescription>
            Registra primero una cuenta de socio para poder asociarle una
            factura.
            <Button
              render={<Link href="/admin/users/create" />}
              nativeButton={false}
              variant="link"
              size="sm"
              className="mt-2 px-0"
            >
              Registrar usuario
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <CreateInvoiceForm members={membersResult.data} />
      )}
    </div>
  );
}
