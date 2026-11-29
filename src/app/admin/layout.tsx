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
    <aside className="fixed inset-y-0 left-0 z-10 flex w-14 flex-col items-center gap-3 border-r border-sidebar-border bg-sidebar p-2 md:sticky md:inset-y-auto md:left-auto md:top-0 md:z-auto md:h-screen md:w-64 md:items-stretch md:p-4">
      <Skeleton className="size-9 md:h-10 md:w-full" />
      <div className="flex flex-col gap-3">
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
      <div className="flex min-h-screen flex-col bg-background text-foreground md:flex-row">
        <Suspense fallback={<AdminSidebarFallback />}>
          <AdminSidebarGuard />
        </Suspense>
        <div className="ml-14 flex min-w-0 flex-1 flex-col md:ml-0">
          <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
          <AppFooter />
        </div>
      </div>
    </div>
  );
}
