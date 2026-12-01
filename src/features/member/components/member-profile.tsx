"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMemberProfile } from "@/features/member/queries";

function ProfileValue({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex flex-col gap-1 border-b py-3 last:border-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{value}</dd>
    </div>
  );
}

export function MemberProfile({ viewerId }: { viewerId: string }) {
  const profileQuery = useMemberProfile(viewerId);

  if (profileQuery.isPending) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-52 w-full" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  if (profileQuery.isError || !profileQuery.data) {
    return (
      <Alert variant="destructive">
        <AlertTitle>No se pudo cargar tu perfil</AlertTitle>
        <AlertDescription>
          {profileQuery.error?.message ??
            "Inténtalo nuevamente más tarde. Si el problema continúa, contacta a la administración."}
        </AlertDescription>
      </Alert>
    );
  }

  const { data: profile } = profileQuery;

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Datos personales</CardTitle>
          <CardDescription>
            La edición de estos datos está a cargo de la administración.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl>
            <ProfileValue label="Nombre" value={profile.name} />
            <ProfileValue label="Apellido" value={profile.lastName} />
            <ProfileValue label="Correo electrónico" value={profile.email} />
            <ProfileValue
              label="Teléfono"
              value={profile.phone ?? "No informado"}
            />
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Datos de socio</CardTitle>
          <CardDescription>
            Información asociada a tu membresía en la cooperativa.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {profile.member ? (
            <dl>
              <ProfileValue
                label="Número de socio"
                value={profile.member.memberNumber}
              />
              <ProfileValue
                label="Documento"
                value={profile.member.documentNumber}
              />
              <ProfileValue
                label="Estado de membresía"
                value={profile.member.isActive ? "Activa" : "Inactiva"}
              />
            </dl>
          ) : (
            <p className="py-3 text-sm text-muted-foreground">
              No encontramos una membresía activa asociada a tu cuenta.
              Contacta a la administración si crees que esto es un error.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
