import { Suspense } from "react";
import { redirect } from "next/navigation";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/core/services/auth/getCurrentUser.service";
import { ROLE_HOME } from "@/core/types/auth/signIn.types";
import { createClient } from "@/lib/supabase/server";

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

function MemberProfileFallback() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-52 w-full" />
      <Skeleton className="h-44 w-full" />
    </div>
  );
}

export default function MemberProfilePage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">Cuenta</p>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Mi perfil
        </h1>
        <p className="text-sm text-muted-foreground">
          Estos son los datos registrados para tu cuenta de socio.
        </p>
      </header>

      <Suspense fallback={<MemberProfileFallback />}>
        <MemberProfileContent />
      </Suspense>
    </div>
  );
}

async function MemberProfileContent() {
  const currentUserResult = await getCurrentUser();

  if (!currentUserResult.ok) {
    if (currentUserResult.code === "UNAUTHORIZED") redirect("/login");
    if (currentUserResult.code === "FORBIDDEN") redirect("/");
    throw new Error("No se pudo validar la sesión del socio.");
  }

  const user = currentUserResult.data;
  if (user.mustChangePassword) redirect("/cambiar-contrasena");
  if (user.role !== "member") redirect(ROLE_HOME[user.role]);

  const supabase = await createClient();
  const [
    { data: profile, error: profileError },
    { data: member, error: memberError },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("phone")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("members")
      .select("member_number, document_number, is_active")
      .eq("profile_id", user.id)
      .maybeSingle(),
  ]);

  if (profileError || memberError) {
      return (
        <Card>
        <CardHeader>
          <CardTitle>No se pudo cargar tu perfil</CardTitle>
          <CardDescription>
            Inténtalo nuevamente más tarde. Si el problema continúa, contacta a
            la administración.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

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
            <ProfileValue label="Nombre" value={user.name} />
            <ProfileValue label="Apellido" value={user.lastName} />
            <ProfileValue label="Correo electrónico" value={user.email} />
            <ProfileValue label="Teléfono" value={profile?.phone ?? "No informado"} />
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
          {member ? (
            <dl>
              <ProfileValue
                label="Número de socio"
                value={member.member_number}
              />
              <ProfileValue
                label="Documento"
                value={member.document_number}
              />
              <ProfileValue
                label="Estado de membresía"
                value={member.is_active ? "Activa" : "Inactiva"}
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
