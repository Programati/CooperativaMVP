import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LockKeyIcon } from "@phosphor-icons/react/dist/ssr";

import { AppFooter } from "@/components/layout/app-footer";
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
import { ChangeTemporaryPasswordForm } from "@/features/auth/components/change-temporary-password-form";

async function ChangePasswordGate() {
  const result = await getCurrentUser();

  if (!result.ok) {
    if (result.code === "UNAUTHORIZED") redirect("/login");
    if (result.code === "FORBIDDEN") redirect("/");
    throw new Error("No se pudo obtener el usuario actual");
  }

  if (!result.data.mustChangePassword) {
    redirect(ROLE_HOME[result.data.role]);
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <div className="flex items-center gap-2">
          <LockKeyIcon aria-hidden="true" className="size-4" weight="regular" />
          <CardTitle as="h1">Cambia tu contraseña</CardTitle>
        </div>
        <CardDescription>
          Por seguridad, la contraseña temporal debe reemplazarse antes de
          continuar a la plataforma.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChangeTemporaryPasswordForm />
      </CardContent>
    </Card>
  );
}

function ChangePasswordFallback() {
  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-4 w-full" />
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-8 w-full" />
      </CardContent>
    </Card>
  );
}

export default function ChangeTemporaryPasswordPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <main className="flex flex-1 items-center justify-center bg-muted/40 p-4">
        <Suspense fallback={<ChangePasswordFallback />}>
          <ChangePasswordGate />
        </Suspense>
      </main>
      <AppFooter />
    </div>
  );
}
