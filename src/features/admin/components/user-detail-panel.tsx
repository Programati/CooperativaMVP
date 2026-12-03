"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { KeyIcon } from "@phosphor-icons/react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { UserDetail } from "@/core/types/users/getUser.types";
import { useResetFormStateOnNavigation } from "@/hooks/use-reset-form-state-on-navigation";
import {
  adminUserQueryKeys,
  useAdminUserDetail,
} from "@/features/admin/users/queries";
import { AccountStatusControl } from "@/features/admin/users/components/user-detail/account-status-control";
import { TemporaryPasswordControl } from "@/features/admin/users/components/user-detail/temporary-password-control";
import { UserProfileForm } from "@/features/admin/users/components/user-detail/user-profile-form";

type UserDetailPanelProps = {
  viewerId: string;
  userId: string;
  canReadMember: boolean;
};

const STATUS_LABELS: Record<UserDetail["status"], string> = {
  pending: "Pendiente",
  active: "Activo",
  inactive: "Inactivo",
};

const STATUS_VARIANTS: Record<
  UserDetail["status"],
  "default" | "secondary" | "outline" | "destructive"
> = {
  pending: "secondary",
  active: "default",
  inactive: "outline",
};

export function UserDetailPanel({
  viewerId,
  userId,
  canReadMember,
}: UserDetailPanelProps) {
  const userQuery = useAdminUserDetail(viewerId, userId, canReadMember);

  if (userQuery.isPending) {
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

  if (userQuery.isError || !userQuery.data) {
    return (
      <Alert variant="destructive">
        <AlertTitle>No se pudo cargar el usuario</AlertTitle>
        <AlertDescription>
          {userQuery.error?.message ?? "Inténtalo nuevamente más tarde."}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <UserDetailCoordinator
      key={userQuery.data.id}
      user={userQuery.data}
      viewerId={viewerId}
    />
  );
}

function UserDetailCoordinator({
  user,
  viewerId,
}: {
  user: UserDetail;
  viewerId: string;
}) {
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(
    null,
  );

  useResetFormStateOnNavigation(() => {
    setActionError(null);
    setTemporaryPassword(null);
  });

  async function invalidateUserQueries() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: adminUserQueryKeys.lists(),
      }),
      queryClient.invalidateQueries({
        queryKey: adminUserQueryKeys.detailsForUser(viewerId, user.id),
      }),
    ]);
  }

  return (
    <div className="flex flex-col gap-6">
      {actionError ? (
        <Alert variant="destructive">
          <AlertTitle>No se pudo completar la acción</AlertTitle>
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      ) : null}

      {temporaryPassword ? (
        <Alert>
          <KeyIcon />
          <AlertTitle>Nueva contraseña temporal generada</AlertTitle>
          <AlertDescription>
            Comparte esta contraseña con el usuario de forma segura. Deberá
            cambiarla al iniciar sesión:{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm font-semibold">
              {temporaryPassword}
            </code>
          </AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <CardTitle className="text-xl">
              {user.name} {user.lastName}
            </CardTitle>
            <CardDescription>{user.email}</CardDescription>
          </div>
          <Badge variant={STATUS_VARIANTS[user.status]}>
            {STATUS_LABELS[user.status]}
          </Badge>
        </CardHeader>

        <CardContent>
          <div className="flex flex-wrap items-center gap-3">
            <AccountStatusControl
              user={user}
              onActionErrorChange={setActionError}
              onMutationSuccess={invalidateUserQueries}
            />
            <TemporaryPasswordControl
              user={user}
              onActionErrorChange={setActionError}
              onTemporaryPasswordChange={setTemporaryPassword}
            />
          </div>
        </CardContent>
      </Card>

      <UserProfileForm
        user={user}
        onActionErrorChange={setActionError}
        onMutationSuccess={invalidateUserQueries}
      />
    </div>
  );
}
