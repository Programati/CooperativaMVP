"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  FloppyDiskIcon,
  KeyIcon,
  UserCheckIcon,
  UserMinusIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";

import { changeUserStatusAction } from "@/actions/users/changeUserStatus.action";
import { reissueTemporaryPasswordAction } from "@/actions/users/reissueTemporaryPassword.action";
import { updateUserAction } from "@/actions/users/updateUser.action";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import type { UserDetail } from "@/core/types/users/getUser.types";
import { useResetFormStateOnNavigation } from "@/hooks/use-reset-form-state-on-navigation";
import {
  adminUserQueryKeys,
  useAdminUserDetail,
} from "@/features/admin/users/queries";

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
  const userQuery = useAdminUserDetail(
    viewerId,
    userId,
    canReadMember,
  );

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
    <UserDetailForm
      key={userQuery.data.id}
      user={userQuery.data}
      viewerId={viewerId}
    />
  );
}

function UserDetailForm({
  user,
  viewerId,
}: {
  user: UserDetail;
  viewerId: string;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isPendingStatus, startStatusTransition] = useTransition();
  const [isPendingPassword, startPasswordTransition] = useTransition();
  const [isPendingUpdate, startUpdateTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(
    null,
  );
  const [email, setEmail] = useState(user.email);
  const [name, setName] = useState(user.name);
  const [lastName, setLastName] = useState(user.lastName);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [memberNumber, setMemberNumber] = useState(
    user.member?.memberNumber ?? "",
  );
  const [documentNumber, setDocumentNumber] = useState(
    user.member?.documentNumber ?? "",
  );

  useResetFormStateOnNavigation(() => {
    setActionError(null);
    setFieldErrors({});
    setTemporaryPassword(null);
  });

  function handleUpdateSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError(null);
    setFieldErrors({});

    startUpdateTransition(async () => {
      const result = await updateUserAction({
        userId: user.id,
        email,
        name,
        lastName,
        phone: phone.trim() === "" ? null : phone,
        ...(user.member
          ? {
              member: {
                memberNumber,
                documentNumber,
              },
            }
          : {}),
      });

      if (!result.ok) {
        if (result.error.fieldErrors) {
          setFieldErrors(result.error.fieldErrors);
        }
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
      toast.success(result.message ?? "Usuario actualizado correctamente.");
    });
  }

  function handleToggleStatus() {
    setActionError(null);
    const nextStatus = user.status === "inactive" ? "active" : "inactive";

    startStatusTransition(async () => {
      const result = await changeUserStatusAction({
        userId: user.id,
        status: nextStatus,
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
      toast.success(
        nextStatus === "active"
          ? "Usuario activado correctamente."
          : "Usuario desactivado correctamente.",
      );
      router.refresh();
    });
  }

  function handleReissuePassword() {
    setActionError(null);
    setTemporaryPassword(null);

    startPasswordTransition(async () => {
      const result = await reissueTemporaryPasswordAction({
        userId: user.id,
      });

      if (!result.ok) {
        setActionError(result.error.message);
        return;
      }

      setTemporaryPassword(result.data.temporaryPassword);
      toast.success("Contraseña temporal reemitida.");
      router.refresh();
    });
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
            <Button
              type="button"
              variant={user.status === "inactive" ? "default" : "outline"}
              disabled={isPendingStatus}
              onClick={handleToggleStatus}
            >
              {isPendingStatus ? (
                <Spinner data-icon="inline-start" />
              ) : user.status === "inactive" ? (
                <UserCheckIcon data-icon="inline-start" />
              ) : (
                <UserMinusIcon data-icon="inline-start" />
              )}
              {user.status === "inactive"
                ? "Activar usuario"
                : "Desactivar usuario"}
            </Button>

            <Button
              type="button"
              variant="outline"
              disabled={isPendingPassword}
              onClick={handleReissuePassword}
            >
              {isPendingPassword ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <KeyIcon data-icon="inline-start" />
              )}
              Reemitir contraseña temporal
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Editar datos del usuario</CardTitle>
          <CardDescription>
            Modifica el nombre, apellido o teléfono de contacto de la cuenta.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpdateSubmit} className="flex flex-col gap-6">
            <FieldGroup>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field data-invalid={Boolean(fieldErrors.name?.length) || undefined}>
                  <FieldLabel htmlFor="user-name">Nombre</FieldLabel>
                  <Input
                    id="user-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.name?.length)}
                    disabled={isPendingUpdate}
                    required
                  />
                  {fieldErrors.name?.[0] ? (
                    <FieldError>{fieldErrors.name[0]}</FieldError>
                  ) : null}
                </Field>

                <Field
                  data-invalid={
                    Boolean(fieldErrors.lastName?.length) || undefined
                  }
                >
                  <FieldLabel htmlFor="user-last-name">Apellido</FieldLabel>
                  <Input
                    id="user-last-name"
                    value={lastName}
                    onChange={(event) => setLastName(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.lastName?.length)}
                    disabled={isPendingUpdate}
                    required
                  />
                  {fieldErrors.lastName?.[0] ? (
                    <FieldError>{fieldErrors.lastName[0]}</FieldError>
                  ) : null}
                </Field>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  data-invalid={Boolean(fieldErrors.email?.length) || undefined}
                >
                  <FieldLabel htmlFor="user-email">
                    Correo electrónico
                  </FieldLabel>
                  <Input
                    id="user-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.email?.length)}
                    disabled={isPendingUpdate}
                    required
                  />
                  {fieldErrors.email?.[0] ? (
                    <FieldError>{fieldErrors.email[0]}</FieldError>
                  ) : null}
                </Field>

                <Field
                  data-invalid={Boolean(fieldErrors.phone?.length) || undefined}
                >
                  <FieldLabel htmlFor="user-phone">Teléfono</FieldLabel>
                  <Input
                    id="user-phone"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="Opcional"
                    aria-invalid={Boolean(fieldErrors.phone?.length)}
                    disabled={isPendingUpdate}
                  />
                  {fieldErrors.phone?.[0] ? (
                    <FieldError>{fieldErrors.phone[0]}</FieldError>
                  ) : null}
                </Field>
              </div>

              {user.member ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field
                    data-invalid={
                      Boolean(fieldErrors["member.memberNumber"]?.length) ||
                      undefined
                    }
                  >
                    <FieldLabel htmlFor="user-member-number">
                      Número de socio
                    </FieldLabel>
                    <Input
                      id="user-member-number"
                      value={memberNumber}
                      onChange={(event) => setMemberNumber(event.target.value)}
                      aria-invalid={Boolean(
                        fieldErrors["member.memberNumber"]?.length,
                      )}
                      disabled={isPendingUpdate}
                      required
                    />
                    {fieldErrors["member.memberNumber"]?.[0] ? (
                      <FieldError>
                        {fieldErrors["member.memberNumber"][0]}
                      </FieldError>
                    ) : null}
                  </Field>

                  <Field
                    data-invalid={
                      Boolean(fieldErrors["member.documentNumber"]?.length) ||
                      undefined
                    }
                  >
                    <FieldLabel htmlFor="user-document-number">
                      Documento
                    </FieldLabel>
                    <Input
                      id="user-document-number"
                      value={documentNumber}
                      onChange={(event) =>
                        setDocumentNumber(event.target.value)
                      }
                      aria-invalid={Boolean(
                        fieldErrors["member.documentNumber"]?.length,
                      )}
                      disabled={isPendingUpdate}
                      required
                    />
                    {fieldErrors["member.documentNumber"]?.[0] ? (
                      <FieldError>
                        {fieldErrors["member.documentNumber"][0]}
                      </FieldError>
                    ) : null}
                  </Field>
                </div>
              ) : null}
            </FieldGroup>

            <div className="flex justify-end">
              <Button type="submit" disabled={isPendingUpdate}>
                {isPendingUpdate ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <FloppyDiskIcon data-icon="inline-start" />
                )}
                Guardar cambios
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
