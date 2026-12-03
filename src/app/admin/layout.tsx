import { Suspense } from "react";
import { redirect } from "next/navigation";

import { AdminSidebar } from "@/components/layout/admin-sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/core/services/auth/getCurrentUser.service";
import { ROLE_HOME } from "@/core/types/auth/signIn.types";
import { AppFooter } from "@/components/layout/app-footer";

// Valida sesión y rol dentro de Suspense sin bloquear el renderizado de {children}.
async function AdminSidebarGuard() {
  const result = await getCurrentUser();

  if (!result.ok) {
    if (result.code === "UNAUTHORIZED") redirect("/login");
    if (result.code === "FORBIDDEN") redirect("/");
    throw new Error("No se pudo obtener el usuario actual");
  }

  const { data: user } = result;
  if (user.mustChangePassword) redirect("/cambiar-contrasena");
  if (user.role !== "admin") redirect(ROLE_HOME[user.role]);

  return <AdminSidebar userName={`${user.name} ${user.lastName}`} />;
}

function AdminSidebarFallback() {
  return (
    <aside className="fixed left-0 top-0 z-10 flex h-14 w-full flex-row items-center justify-between border-b border-sidebar-border bg-sidebar px-4 md:sticky md:inset-y-auto md:left-auto md:top-0 md:z-auto md:h-screen md:w-64 md:flex-col md:items-stretch md:justify-start md:gap-3 md:border-b-0 md:border-r md:p-4">
      <Skeleton className="size-9 md:h-10 md:w-full" />
      <Skeleton className="size-8 md:hidden" />
      <div className="hidden flex-col gap-3 md:flex">
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton
            key={index}
            className="size-7 md:h-7 md:w-full"
          />
        ))}
      </div>
    </aside>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-background">
      <div className="flex min-h-screen flex-col bg-background pt-14 text-foreground md:flex-row md:pt-0">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-background focus:px-4 focus:py-2 focus:text-foreground focus:ring-2 focus:ring-ring">
          Saltar al contenido principal
        </a>
        <Suspense fallback={<AdminSidebarFallback />}>
          <AdminSidebarGuard />
        </Suspense>
        <div className="flex min-w-0 flex-1 flex-col">
          <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 p-3 sm:p-6 lg:p-8">{children}</main>
          <AppFooter />
        </div>
      </div>
    </div>
  );
}
