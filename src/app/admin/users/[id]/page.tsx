import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeftIcon } from "@phosphor-icons/react/ssr";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getUserSchema } from "@/core/schemas/users/getUser.schema";
import { getCurrentUser } from "@/core/services/auth/getCurrentUser.service";
import { getUser } from "@/core/services/users/getUser.service";
import { UserDetailPanel } from "@/features/admin/components/user-detail-panel";
import { createClient } from "@/lib/supabase/server";

type UserDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

function UserDetailFallback() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Detalle de usuario</CardTitle>
        <CardDescription>Cargando información del usuario...</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-48 w-full" />
      </CardContent>
    </Card>
  );
}

function UserDetailError({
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

export default function UserDetailPage({ params }: UserDetailPageProps) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <header className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Detalle de usuario
          </h1>
          <p className="text-sm text-muted-foreground">
            Consulta la información completa de la cuenta y administra su acceso.
          </p>
        </header>

        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href="/admin/users" />}
        >
          <ArrowLeftIcon data-icon="inline-start" />
          Volver al listado
        </Button>
      </div>

      <Suspense fallback={<UserDetailFallback />}>
        <UserDetailContent params={params} />
      </Suspense>
    </div>
  );
}

async function UserDetailContent({ params }: UserDetailPageProps) {
  const currentUserResult = await getCurrentUser();

  if (!currentUserResult.ok) {
    if (currentUserResult.code === "UNAUTHORIZED") redirect("/login");
    if (currentUserResult.code === "FORBIDDEN") redirect("/");
    return (
      <UserDetailError
        title="No se pudo validar la sesión"
        description="Inténtalo nuevamente más tarde."
      />
    );
  }

  if (currentUserResult.data.mustChangePassword) {
    redirect("/cambiar-contrasena");
  }

  const supabase = await createClient();
  const { data: canManageUsers, error: permissionError } = await supabase.rpc(
    "has_permission",
    { p_code: "users.manage" },
  );

  if (permissionError) {
    return (
      <UserDetailError
        title="No se pudo validar el permiso"
        description="Inténtalo nuevamente más tarde."
      />
    );
  }

  if (!canManageUsers) {
    redirect("/");
  }

  const { id } = await params;
  const parsed = getUserSchema.safeParse({ userId: id });
  if (!parsed.success) {
    return (
      <UserDetailError
        title="Identificador inválido"
        description="El identificador del usuario no tiene un formato válido."
      />
    );
  }

  const { data: canReadMember, error: memberPermissionError } =
    await supabase.rpc("has_permission", { p_code: "members.manage" });

  if (memberPermissionError) {
    return (
      <UserDetailError
        title="No se pudo validar el permiso de socios"
        description="Inténtalo nuevamente más tarde."
      />
    );
  }

  const result = await getUser(
    supabase,
    parsed.data.userId,
    Boolean(canReadMember),
  );

  if (!result.ok) {
    return (
      <UserDetailError
        title={
          result.error.code === "NOT_FOUND"
            ? "Usuario no encontrado"
            : "No se pudo cargar el usuario"
        }
        description={result.error.message}
      />
    );
  }

  return <UserDetailPanel user={result.data} />;
}
