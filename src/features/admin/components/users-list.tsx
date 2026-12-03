"use client";

import { useState } from "react";
import Link from "next/link";
import { UsersThreeIcon } from "@phosphor-icons/react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCaption,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ListUsersInput } from "@/core/schemas/users/listUsers.schema";
import type { UserListItem } from "@/core/types/users/listUsers.types";
import { UserDetailDialog } from "@/features/admin/users/components/users-list/user-detail-dialog";
import { UserRow } from "@/features/admin/users/components/users-list/user-row";
import { UsersFilters } from "@/features/admin/users/components/users-list/users-filters";
import { useAdminUsers } from "@/features/admin/users/queries";

type UsersListProps = {
  viewerId: string;
  canReadMember: boolean;
  filters: ListUsersInput;
  roleFilter: "all" | "admin" | "member";
  statusFilter: "all" | "pending" | "active" | "inactive";
  returnTo: string;
};

export function UsersList({
  viewerId,
  canReadMember,
  filters,
  roleFilter,
  statusFilter,
  returnTo,
}: UsersListProps) {
  const [selectedUser, setSelectedUser] = useState<UserListItem | null>(null);
  const usersQuery = useAdminUsers(viewerId, filters);
  const users = usersQuery.data;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Usuarios de la cooperativa</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <UsersFilters
          key={JSON.stringify(filters)}
          filters={filters}
          roleFilter={roleFilter}
          statusFilter={statusFilter}
        />

        {usersQuery.isPending ? (
          <div className="flex flex-col gap-3" aria-label="Cargando usuarios">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-72 w-full" />
          </div>
        ) : usersQuery.isError ? (
          <Alert variant="destructive">
            <AlertTitle>No se pudo cargar el listado</AlertTitle>
            <AlertDescription>{usersQuery.error.message}</AlertDescription>
          </Alert>
        ) : users?.length === 0 ? (
          <Empty className="min-h-56 border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <UsersThreeIcon aria-hidden="true" weight="regular" />
              </EmptyMedia>
              <EmptyTitle>No hay usuarios para mostrar</EmptyTitle>
              <EmptyDescription>
                Prueba con otros filtros o limpia la búsqueda.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button
                render={<Link href="/admin/users" />}
                nativeButton={false}
                variant="outline"
              >
                Limpiar filtros
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <>
            {usersQuery.isPlaceholderData && (
              <p
                className="flex items-center gap-2 text-sm text-muted-foreground"
                role="status"
              >
                <Spinner data-icon="inline-start" />
                Actualizando resultados...
              </p>
            )}
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {users?.length} {users?.length === 1 ? "usuario" : "usuarios"}
            </p>
            <div className="overflow-hidden border">
              <Table>
                <TableCaption>
                  Usuarios encontrados con los filtros seleccionados.
                </TableCaption>
                <TableHeader>
                  <TableRow>
                    <TableHead>Apellido y nombre</TableHead>
                    <TableHead>Roles</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users?.map((user) => (
                    <UserRow
                      key={user.id}
                      user={user}
                      viewerId={viewerId}
                      returnTo={returnTo}
                      onViewDetail={() => setSelectedUser(user)}
                    />
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}

        <UserDetailDialog
          open={selectedUser !== null}
          user={selectedUser}
          viewerId={viewerId}
          canReadMember={canReadMember}
          returnTo={returnTo}
          onOpenChange={(open) => {
            if (!open) setSelectedUser(null);
          }}
        />
      </CardContent>
    </Card>
  );
}
