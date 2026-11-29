"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Form from "next/form";
import { useFormStatus } from "react-dom";
import {
  EyeIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  UserMinusIcon,
  UserPlusIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";

import { changeUserStatusAction } from "@/actions/users/changeUserStatus.action";
import { getUserAction } from "@/actions/users/getUser.action";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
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
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Skeleton } from "@/components/ui/skeleton";
import type { UserDetail } from "@/core/types/users/getUser.types";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ListUsersInput } from "@/core/schemas/users/listUsers.schema";
import type { UserListItem } from "@/core/types/users/listUsers.types";

type UsersListProps = {
  users: UserListItem[];
  filters: ListUsersInput;
  roleFilter: "all" | "admin" | "member";
  statusFilter: "all" | "pending" | "active" | "inactive";
};

const STATUS_LABELS: Record<UserListItem["status"], string> = {
  pending: "Pendiente",
  active: "Activo",
  inactive: "De baja",
};

function displayName(user: UserListItem) {
  return `${user.name} ${user.lastName}`;
}

function StatusBadge({ status }: { status: UserListItem["status"] }) {
  const variant =
    status === "active"
      ? "default"
      : status === "inactive"
        ? "destructive"
        : "secondary";

  return <Badge variant={variant}>{STATUS_LABELS[status]}</Badge>;
}

export function UsersList({
  users,
  filters,
  roleFilter,
  statusFilter,
}: UsersListProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Usuarios de la cooperativa</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <UsersFilters
          filters={filters}
          roleFilter={roleFilter}
          statusFilter={statusFilter}
        />

        {users.length === 0 ? (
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
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {users.length} {users.length === 1 ? "usuario" : "usuarios"}
            </p>
            <div className="overflow-hidden border">
              <Table>
                <TableCaption>
                  Usuarios encontrados con los filtros seleccionados.
                </TableCaption>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Correo electrónico</TableHead>
                    <TableHead>Roles</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => (
                    <UserRow key={user.id} user={user} />
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function UsersFilters({
  filters,
  roleFilter: initialRoleFilter,
  statusFilter: initialStatusFilter,
}: {
  filters: ListUsersInput;
  roleFilter: UsersListProps["roleFilter"];
  statusFilter: UsersListProps["statusFilter"];
}) {
  const [roleFilter, setRoleFilter] = useState(initialRoleFilter);
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);

  return (
    <Form
      action="/admin/users"
      className="flex flex-col gap-4 border-b pb-5"
    >
      <FieldGroup className="grid gap-4 md:grid-cols-2 xl:grid-cols-[minmax(14rem,2fr)_minmax(10rem,1fr)_minmax(10rem,1fr)]">
        <Field>
          <FieldLabel htmlFor="users-search">Buscar usuario</FieldLabel>
          <Input
            id="users-search"
            name="search"
            type="search"
            maxLength={100}
            defaultValue={filters.search}
            placeholder="Nombre, apellido o correo"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="users-role-filter">Rol</FieldLabel>
          <Select
            value={roleFilter}
            onValueChange={(value) => {
              if (value) setRoleFilter(value);
            }}
          >
            <SelectTrigger id="users-role-filter" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">Todos los roles</SelectItem>
                <SelectItem value="admin">Administradores</SelectItem>
                <SelectItem value="member">Socios</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
          <input type="hidden" name="roleCode" value={roleFilter} />
        </Field>

        <Field>
          <FieldLabel htmlFor="users-status-filter">Estado de cuenta</FieldLabel>
          <Select
            value={statusFilter}
            onValueChange={(value) => {
              if (value) setStatusFilter(value);
            }}
          >
            <SelectTrigger id="users-status-filter" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="active">Activos</SelectItem>
                <SelectItem value="inactive">Dados de baja</SelectItem>
                <SelectItem value="pending">Pendientes</SelectItem>
                <SelectItem value="all">Todos los estados</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
          <input type="hidden" name="status" value={statusFilter} />
        </Field>
      </FieldGroup>

      <div className="flex flex-wrap gap-2">
        <ApplyFiltersButton />
        <Button
          render={<Link href="/admin/users" />}
          nativeButton={false}
          variant="outline"
        >
          Limpiar
        </Button>
      </div>
    </Form>
  );
}

function ApplyFiltersButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} aria-busy={pending}>
      {pending ? (
        <>
          <Spinner data-icon="inline-start" />
          Aplicando filtros...
        </>
      ) : (
        <>
          <MagnifyingGlassIcon data-icon="inline-start" weight="regular" />
          Aplicar filtros
        </>
      )}
    </Button>
  );
}

function UserRow({ user }: { user: UserListItem }) {
  const [isPending, startTransition] = useTransition();
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [userDetail, setUserDetail] = useState<UserDetail | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleOpenDetail() {
    setIsDetailOpen(true);
    setDetailError(null);
    setDetailLoading(true);
    const result = await getUserAction({ userId: user.id });
    setDetailLoading(false);
    if (!result.ok) {
      setDetailError(result.error.message);
      return;
    }
    setUserDetail(result.data);
  }
  const targetStatus =
    user.status === "active" ? "inactive" : user.status === "inactive" ? "active" : null;
  const confirmationTitle =
    targetStatus === "inactive"
      ? "¿Confirmas la baja de esta cuenta?"
      : "¿Confirmas el alta de esta cuenta?";
  const confirmButtonLabel =
    targetStatus === "inactive" ? "Confirmar baja" : "Confirmar alta";
  const UserStatusIcon =
    targetStatus === "inactive" ? UserMinusIcon : UserPlusIcon;

  function confirmStatusChange() {
    if (!targetStatus) return;

    startTransition(async () => {
      try {
        const result = await changeUserStatusAction({
          userId: user.id,
          status: targetStatus,
        });

        if (!result.ok) {
          setActionError(result.error.message);
          return;
        }

        toast.success(result.message);
        setActionError(null);
        setIsConfirmationOpen(false);
      } catch (error) {
        console.error("UsersList status update failed", {
          errorName: error instanceof Error ? error.name : "UnknownError",
        });
        setActionError("No se pudo cambiar el estado. Inténtalo nuevamente.");
      }
    });
  }

  return (
    <>
      <TableRow>
        <TableCell className="font-medium">{displayName(user)}</TableCell>
        <TableCell>{user.email}</TableCell>
        <TableCell>
          <div className="flex flex-wrap gap-1">
            {user.roles.length > 0 ? (
              user.roles.map((role) => (
                <Badge key={role.code} variant="secondary">
                  {role.name}
                </Badge>
              ))
            ) : (
              <span className="text-muted-foreground">Sin rol asignado</span>
            )}
          </div>
        </TableCell>
        <TableCell>
          <StatusBadge status={user.status} />
        </TableCell>
        <TableCell>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleOpenDetail}
              aria-label={`Ver detalle de ${displayName(user)}`}
            >
              <EyeIcon data-icon="inline-start" weight="regular" />
              Ver
            </Button>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href={`/admin/users/${user.id}`} />}
              aria-label={`Editar ${displayName(user)}`}
            >
              <PencilSimpleIcon data-icon="inline-start" weight="regular" />
              Editar
            </Button>
            {targetStatus ? (
              <Button
                type="button"
                variant={targetStatus === "inactive" ? "destructive" : "outline"}
                size="sm"
                disabled={isPending}
                onClick={() => {
                  setActionError(null);
                  setIsConfirmationOpen(true);
                }}
                aria-label={`${targetStatus === "inactive" ? "Dar de baja" : "Dar de alta"} a ${displayName(user)}`}
              >
                <UserStatusIcon data-icon="inline-start" weight="regular" />
                {targetStatus === "inactive" ? "Dar de baja" : "Dar de alta"}
              </Button>
            ) : (
              <span className="self-center text-xs text-muted-foreground">
                Sin acción de estado
              </span>
            )}
          </div>
        </TableCell>
      </TableRow>

      {targetStatus && (
        <AlertDialog
          open={isConfirmationOpen}
          onOpenChange={(open) => {
            if (!open && !isPending) {
              setIsConfirmationOpen(false);
              setActionError(null);
            }
          }}
        >
          <AlertDialogContent className="sm:max-w-lg">
            <AlertDialogHeader>
              <AlertDialogTitle>{confirmationTitle}</AlertDialogTitle>
              <AlertDialogDescription>
                Verifica los datos de la persona antes de confirmar esta acción.
              </AlertDialogDescription>
            </AlertDialogHeader>

            <dl className="grid gap-3 border-y py-4 text-sm sm:grid-cols-[7rem_1fr]">
              <dt className="text-muted-foreground">Nombre</dt>
              <dd className="font-medium">{displayName(user)}</dd>
              <dt className="text-muted-foreground">Correo</dt>
              <dd className="break-all">{user.email}</dd>
              <dt className="text-muted-foreground">Roles</dt>
              <dd className="flex flex-wrap gap-1">
                {user.roles.length > 0
                  ? user.roles.map((role) => (
                      <Badge key={role.code} variant="secondary">
                        {role.name}
                      </Badge>
                    ))
                  : "Sin rol asignado"}
              </dd>
              <dt className="text-muted-foreground">Estado actual</dt>
              <dd>
                <StatusBadge status={user.status} />
              </dd>
            </dl>

            <Alert
              variant={targetStatus === "inactive" ? "destructive" : "default"}
            >
              <AlertDescription>
                {targetStatus === "inactive"
                  ? "La persona perderá el acceso a la aplicación. Sus datos, roles, membresía y facturas se conservarán."
                  : "La persona recuperará el acceso correspondiente a sus roles activos."}
              </AlertDescription>
            </Alert>

            {actionError && (
              <Alert variant="destructive">
                <AlertDescription>{actionError}</AlertDescription>
              </Alert>
            )}

            <AlertDialogFooter>
              <AlertDialogCancel disabled={isPending}>
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction
                variant={targetStatus === "inactive" ? "destructive" : "default"}
                disabled={isPending}
                onClick={confirmStatusChange}
              >
                {isPending ? (
                  <>
                    <Spinner data-icon="inline-start" />
                    Procesando...
                  </>
                ) : (
                  <>
                    <UserStatusIcon
                      data-icon="inline-start"
                      weight="regular"
                    />
                    {confirmButtonLabel}
                  </>
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      <AlertDialog
        open={isDetailOpen}
        onOpenChange={(open) => {
          setIsDetailOpen(open);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Detalle de usuario</AlertDialogTitle>
            <AlertDialogDescription>
              Información completa de la cuenta seleccionada.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {detailLoading ? (
            <div className="flex flex-col gap-3 py-2">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-1/2" />
            </div>
          ) : detailError ? (
            <Alert variant="destructive">
              <AlertTitle>No se pudo cargar el detalle</AlertTitle>
              <AlertDescription>{detailError}</AlertDescription>
            </Alert>
          ) : userDetail ? (
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs font-medium text-muted-foreground">
                  Nombre completo
                </dt>
                <dd>
                  {userDetail.name} {userDetail.lastName}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs font-medium text-muted-foreground">
                  Correo electrónico
                </dt>
                <dd className="break-all">{userDetail.email}</dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs font-medium text-muted-foreground">
                  Teléfono
                </dt>
                <dd>{userDetail.phone || "No registrado"}</dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs font-medium text-muted-foreground">
                  Estado
                </dt>
                <dd>
                  <StatusBadge status={userDetail.status} />
                </dd>
              </div>
              <div className="flex flex-col gap-1 sm:col-span-2">
                <dt className="text-xs font-medium text-muted-foreground">
                  Roles
                </dt>
                <dd className="flex flex-wrap gap-1.5">
                  {userDetail.roles.length > 0 ? (
                    userDetail.roles.map((role) => (
                      <Badge key={role.code} variant="secondary">
                        {role.name}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-muted-foreground">
                      Sin roles asignados
                    </span>
                  )}
                </dd>
              </div>
              {userDetail.member ? (
                <>
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-xs font-medium text-muted-foreground">
                      Número de socio
                    </dt>
                    <dd>{userDetail.member.memberNumber}</dd>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-xs font-medium text-muted-foreground">
                      Documento
                    </dt>
                    <dd>{userDetail.member.documentNumber}</dd>
                  </div>
                </>
              ) : null}
            </dl>
          ) : null}

          <AlertDialogFooter>
            <AlertDialogCancel>Cerrar</AlertDialogCancel>
            <AlertDialogAction
              nativeButton={false}
              onClick={() => setIsDetailOpen(false)}
              render={<Link href={`/admin/users/${user.id}`} />}
            >
              Editar usuario
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
