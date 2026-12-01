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
import { listUsersSchema } from "@/core/schemas/users/listUsers.schema";
import { getCurrentUser } from "@/core/services/auth/getCurrentUser.service";
import { buildUsersListHref } from "@/features/admin/users/navigation";
import { createClient } from "@/lib/supabase/server";
import { UsersList } from "@/features/admin/components/users-list";

type UsersPageProps = {
  searchParams: Promise<{
    search?: string | string[];
    roleCode?: string | string[];
    status?: string | string[];
  }>;
};

function getRoleFilter(value: string | string[] | undefined) {
  if (value === "admin" || value === "member") return value;
  return "all";
}

function getStatusFilter(value: string | string[] | undefined) {
  if (
    value === "pending" ||
    value === "active" ||
    value === "inactive" ||
    value === "all"
  ) {
    return value;
  }
  return value === undefined ? "active" : "all";
}

function UsersPageFallback() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Usuarios de la cooperativa</CardTitle>
        <CardDescription>Cargando el listado...</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-72 w-full" />
      </CardContent>
    </Card>
  );
}

function UsersPageError({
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

export default function UsersPage({ searchParams }: UsersPageProps) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Consultar usuarios
        </h1>
        <p className="text-sm text-muted-foreground">
          Busca cuentas, combina filtros de rol y estado, y administra su
          acceso.
        </p>
      </header>

      <Suspense fallback={<UsersPageFallback />}>
        <UsersPageContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function UsersPageContent({ searchParams }: UsersPageProps) {
  const currentUserResult = await getCurrentUser();

  if (!currentUserResult.ok) {
    if (currentUserResult.code === "UNAUTHORIZED") redirect("/login");
    if (currentUserResult.code === "FORBIDDEN") redirect("/");
    return (
      <UsersPageError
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
      <UsersPageError
        title="No se pudo validar el permiso"
        description="Inténtalo nuevamente más tarde."
      />
    );
  }

  const canManageUsers = permissions?.includes("users.manage") ?? false;
  if (!canManageUsers) redirect("/");
  const canReadMember = permissions?.includes("members.manage") ?? false;

  const params = await searchParams;
  const roleFilter = getRoleFilter(params.roleCode);
  const statusFilter = getStatusFilter(params.status);
  const parsedFilters = listUsersSchema.safeParse({
    search: params.search,
    roleCode: params.roleCode ?? "all",
    status: params.status ?? "active",
  });

  if (!parsedFilters.success) {
    return (
      <UsersPageError
        title="No se pudieron aplicar los filtros"
        description="Revisa los valores de búsqueda y vuelve a intentarlo."
      />
    );
  }

  return (
    <UsersList
      viewerId={currentUserResult.data.id}
      canReadMember={canReadMember}
      filters={parsedFilters.data}
      roleFilter={roleFilter}
      statusFilter={statusFilter}
      returnTo={buildUsersListHref({
        search: parsedFilters.data.search,
        roleFilter,
        statusFilter,
      })}
    />
  );
}
