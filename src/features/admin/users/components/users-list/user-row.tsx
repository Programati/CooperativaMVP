import { useState, useTransition } from "react";
import Link from "next/link";
import {
  EyeIcon,
  PencilSimpleIcon,
  UserMinusIcon,
  UserPlusIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

import { changeUserStatusAction } from "@/actions/users/changeUserStatus.action";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import {
  TableCell,
  TableRow,
} from "@/components/ui/table";
import type { UserListItem } from "@/core/types/users/listUsers.types";
import { buildUserDetailHref } from "@/features/admin/users/navigation";
import { adminUserQueryKeys } from "@/features/admin/users/queries";
import { UserStatusBadge } from "./user-status-badge";
import { Spinner } from "@/components/ui/spinner";

type UserRowProps = {
  user: UserListItem;
  viewerId: string;
  returnTo: string;
  onViewDetail: () => void;
};

function displayName(user: UserListItem) {
  return `${user.lastName} ${user.name}`;
}

export function UserRow({
  user,
  viewerId,
  returnTo,
  onViewDetail,
}: UserRowProps) {
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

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

        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: adminUserQueryKeys.lists(),
          }),
          queryClient.invalidateQueries({
            queryKey: adminUserQueryKeys.detailsForUser(viewerId, user.id),
          }),
        ]);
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
          <UserStatusBadge status={user.status} />
        </TableCell>
        <TableCell>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onViewDetail}
              aria-label={`Ver detalle de ${displayName(user)}`}
            >
              <EyeIcon data-icon="inline-start" weight="regular" />
              Ver
            </Button>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href={buildUserDetailHref(user.id, returnTo)} />}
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
                <UserStatusBadge status={user.status} />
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
                    <UserStatusIcon data-icon="inline-start" weight="regular" />
                    {confirmButtonLabel}
                  </>
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  );
}
