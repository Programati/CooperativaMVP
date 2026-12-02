import { Suspense } from "react";
import { redirect } from "next/navigation";

import { LogoutButton } from "@/features/auth/components/logout-button";
import { AppHeader } from "@/components/layout/app-header";
import { AppFooter } from "@/components/layout/app-footer";
import { PublicFeatureList } from "@/components/layout/public-feature-list";
import { LoginLink } from "@/features/auth/components/login-link";

import { getCurrentUser } from "@/core/services/auth/getCurrentUser.service";
import { ROLE_HOME } from "@/core/types/auth/signIn.types";

async function SessionAction() {
  const result = await getCurrentUser();

  if (result.ok) {
    redirect(
      result.data.mustChangePassword
        ? "/cambiar-contrasena"
        : ROLE_HOME[result.data.role],
    );
  }
  if (result.code === "INTERNAL_ERROR") {
    throw new Error("No se pudo obtener el usuario actual");
  }

  if (result.code === "FORBIDDEN") {
    return (
      <div className="flex flex-col items-center gap-3">
        <p className="text-sm text-muted-foreground">
          Tu cuenta no tiene acceso. Contacta al administrador.
        </p>
        <LogoutButton />
      </div>
    );
  }

  return <LoginLink />;
}

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <AppHeader />
      <main className="flex flex-1 items-center justify-center bg-background px-6 py-16 text-foreground">
        <div className="flex w-full max-w-xl flex-col items-center gap-8 text-center">
          <div className="flex flex-col items-center gap-4">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Bienvenido a CooperativaMVP
            </h1>
            <p className="max-w-md text-base leading-7 text-muted-foreground">
              El portal de la cooperativa donde cada socio puede consultar y
              descargar sus facturas de forma simple y segura.
            </p>
          </div>

          <Suspense fallback={<LoginLink />}>
            <SessionAction />
          </Suspense>

          <PublicFeatureList />

          <p className="text-xs text-muted-foreground">
            ¿No tienes cuenta? Las cuentas las crea el administrador de la
            cooperativa.
          </p>
        </div>
      </main>
      <AppFooter />
    </div>
  );
}
