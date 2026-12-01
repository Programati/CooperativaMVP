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
import { UserDetailPanel } from "@/features/admin/components/user-detail-panel";
import { normalizeUsersListHref } from "@/features/admin/users/navigation";
import { createClient } from "@/lib/supabase/server";

type UserDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    returnTo?: string | string[];
  }>;
};

type UserDetailContentProps = Pick<UserDetailPageProps, "params">;
type UserDetailBackLinkProps = Pick<UserDetailPageProps, "searchParams">;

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

export default function UserDetailPage({
  params,
  searchParams,
}: UserDetailPageProps) {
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

        <Suspense fallback={<UserDetailBackLinkFallback />}>
          <UserDetailBackLink searchParams={searchParams} />
        </Suspense>
      </div>

      <Suspense fallback={<UserDetailFallback />}>
        <UserDetailContent params={params} />
      </Suspense>
    </div>
  );
}

async function UserDetailBackLink({ searchParams }: UserDetailBackLinkProps) {
  const { returnTo } = await searchParams;

  return (
    <Button
      variant="outline"
      size="sm"
      nativeButton={false}
      render={<Link href={normalizeUsersListHref(returnTo)} />}
    >
      <ArrowLeftIcon data-icon="inline-start" />
      Volver al listado
    </Button>
  );
}

function UserDetailBackLinkFallback() {
  return (
    <Button variant="outline" size="sm" disabled>
      <ArrowLeftIcon data-icon="inline-start" />
      Volver al listado
    </Button>
  );
}

async function UserDetailContent({ params }: UserDetailContentProps) {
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
  const { data: permissions, error: permissionError } = await supabase.rpc(
    "has_permissions",
    { p_codes: ["users.manage", "members.manage"] },
  );

  if (permissionError) {
    return (
      <UserDetailError
        title="No se pudo validar el permiso"
        description="Inténtalo nuevamente más tarde."
      />
    );
  }

  const canManageUsers = permissions?.includes("users.manage") ?? false;
  if (!canManageUsers) {
    redirect("/");
  }
  const canReadMember = permissions?.includes("members.manage") ?? false;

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

  return (
    <UserDetailPanel
      viewerId={currentUserResult.data.id}
      userId={parsed.data.userId}
      canReadMember={canReadMember}
    />
  );
}
