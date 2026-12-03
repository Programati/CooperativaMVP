import Link from "next/link";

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
import { Skeleton } from "@/components/ui/skeleton";
import type { UserListItem } from "@/core/types/users/listUsers.types";
import { buildUserDetailHref } from "@/features/admin/users/navigation";
import { useAdminUserDetail } from "@/features/admin/users/queries";
import { UserStatusBadge } from "./user-status-badge";

type UserDetailDialogProps = {
  open: boolean;
  user: UserListItem | null;
  viewerId: string;
  canReadMember: boolean;
  returnTo: string;
  onOpenChange: (open: boolean) => void;
};

export function UserDetailDialog({
  open,
  user,
  viewerId,
  canReadMember,
  returnTo,
  onOpenChange,
}: UserDetailDialogProps) {
  const userDetailQuery = useAdminUserDetail(
    viewerId,
    user?.id ?? "",
    canReadMember,
    open && user !== null,
  );
  const userDetail = userDetailQuery.data;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Detalle de usuario</AlertDialogTitle>
          <AlertDialogDescription>
            Información completa de la cuenta seleccionada.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {userDetailQuery.isPending ? (
          <div className="flex flex-col gap-3 py-2">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-1/2" />
          </div>
        ) : userDetailQuery.isError ? (
          <Alert variant="destructive">
            <AlertTitle>No se pudo cargar el detalle</AlertTitle>
            <AlertDescription>{userDetailQuery.error.message}</AlertDescription>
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
                <UserStatusBadge status={userDetail.status} />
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
          {user ? (
            <AlertDialogAction
              nativeButton={false}
              onClick={() => onOpenChange(false)}
              render={<Link href={buildUserDetailHref(user.id, returnTo)} />}
            >
              Editar usuario
            </AlertDialogAction>
          ) : null}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
