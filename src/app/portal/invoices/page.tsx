import { Suspense } from "react";
import { redirect } from "next/navigation";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/core/services/auth/getCurrentUser.service";
import { MemberInvoicesList } from "@/features/member/components/member-invoices-list";
import { ROLE_HOME } from "@/core/types/auth/signIn.types";
import { createClient } from "@/lib/supabase/server";

type MemberInvoicesPageProps = {
  searchParams: Promise<{ download?: string | string[] }>;
};

function MemberInvoicesFallback() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Historial de facturas</CardTitle>
        <CardDescription>Cargando tus facturas...</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </CardContent>
    </Card>
  );
}

export default function MemberInvoicesPage({
  searchParams,
}: MemberInvoicesPageProps) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">Facturación</p>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Mis facturas
        </h1>
        <p className="text-sm text-muted-foreground">
          Consulta tus facturas y descarga cada comprobante en PDF.
        </p>
      </header>

      <Suspense fallback={<MemberInvoicesFallback />}>
        <MemberInvoicesContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function MemberInvoicesContent({
  searchParams,
}: MemberInvoicesPageProps) {
  const currentUserResult = await getCurrentUser();

  if (!currentUserResult.ok) {
    if (currentUserResult.code === "UNAUTHORIZED") redirect("/login");
    if (currentUserResult.code === "FORBIDDEN") redirect("/");
    throw new Error("No se pudo validar la sesión del socio.");
  }

  const user = currentUserResult.data;
  if (user.mustChangePassword) redirect("/cambiar-contrasena");
  if (user.role !== "member") redirect(ROLE_HOME[user.role]);

  const supabase = await createClient();
  const { data: member, error: memberError } = await supabase
    .from("members")
    .select("id")
    .eq("profile_id", user.id)
    .maybeSingle();

  if (memberError) {
    return (
      <Card className="mx-auto w-full max-w-5xl">
        <CardHeader>
          <CardTitle>No se pudieron cargar tus facturas</CardTitle>
          <CardDescription>
            Inténtalo nuevamente más tarde. Si el problema continúa, contacta a
            la administración.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (!member) {
    return (
      <Card className="mx-auto w-full max-w-5xl">
        <CardHeader>
          <CardTitle>No encontramos una membresía activa</CardTitle>
          <CardDescription>
            No es posible consultar facturas para esta cuenta. Contacta a la
            administración de la cooperativa.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const { data: invoices, error: invoicesError } = await supabase
    .from("invoices")
    .select("id, invoice_number, period")
    .eq("member_id", member.id)
    .order("period", { ascending: false });

  if (invoicesError) {
    return (
      <Card className="mx-auto w-full max-w-5xl">
        <CardHeader>
          <CardTitle>No se pudieron cargar tus facturas</CardTitle>
          <CardDescription>
            Inténtalo nuevamente más tarde. Si el problema continúa, contacta a
            la administración.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const { download } = await searchParams;
  const downloadStatus = Array.isArray(download) ? download[0] : download;

  return (
    <MemberInvoicesList
      invoices={invoices}
      downloadStatus={downloadStatus}
    />
  );
}
