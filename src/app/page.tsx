import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FileText, LogIn, ShieldCheck } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { AppFooter } from "@/components/layout/app-footer";
import { AppHeader } from "@/components/layout/app-header";
import { getCurrentUser } from "@/core/services/auth/getCurrentUser.service";
import { ROLE_HOME } from "@/core/types/auth/signIn.types";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { cn } from "@/lib/utils";

function LoginLink() {
  return (
    <Link href="/login" className={cn(buttonVariants({ size: "lg" }), "gap-2")}>
      <LogIn className="size-4" />
      Iniciar sesión
    </Link>
  );
}

// Con acceso → destino según rol. Sin acceso → opción de cerrar sesión. Sin sesión → login.
async function SessionAction() {
  const result = await getCurrentUser();

  if (result.ok) redirect(ROLE_HOME[result.data.role]);
  if (result.code === "INTERNAL_ERROR") {
    throw new Error("No se pudo obtener el usuario actual");
  }

  if (result.code === "FORBIDDEN") {
    return (
      <div className="flex flex-col items-center gap-3">
        <p className="text-sm text-zinc-600">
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
      <main className="flex flex-1 items-center justify-center bg-zinc-50 px-6 py-16">
        <div className="flex w-full max-w-xl flex-col items-center gap-8 text-center">
          <div className="flex flex-col items-center gap-4">
            <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl">
              Bienvenido a CooperativaMVP
            </h1>
            <p className="max-w-md text-base leading-7 text-zinc-600">
              El portal de la cooperativa donde cada socio puede consultar y
              descargar sus facturas de forma simple y segura.
            </p>
          </div>

          <Suspense fallback={<LoginLink />}>
            <SessionAction />
          </Suspense>

          <ul className="flex flex-col gap-3 text-sm text-zinc-600 sm:flex-row sm:gap-8">
            <li className="flex items-center justify-center gap-2">
              <FileText className="size-4 text-zinc-500" />
              Tus facturas en un solo lugar
            </li>
            <li className="flex items-center justify-center gap-2">
              <ShieldCheck className="size-4 text-zinc-500" />
              Acceso privado y protegido
            </li>
          </ul>

          <p className="text-xs text-zinc-500">
            ¿No tienes cuenta? Las cuentas las crea el administrador de la
            cooperativa.
          </p>
        </div>
      </main>
      <AppFooter />
    </div>
  );
}
