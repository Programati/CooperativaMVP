import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";

import { AdminSidebar } from "@/components/layout/admin-sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/core/services/auth/getCurrentUser.service";
import { ROLE_HOME } from "@/core/types/auth/signIn.types";
import { AppFooter } from "@/components/layout/app-footer";

// Valida sesión y rol dentro de Suspense (acceso a cookies en tiempo de request).
async function AdminGuard({ children }: { children: ReactNode }) {
  const result = await getCurrentUser();

  if (!result.ok) {
    if (result.code === "UNAUTHORIZED") redirect("/login");
    if (result.code === "FORBIDDEN") redirect("/");
    throw new Error("No se pudo obtener el usuario actual");
  }

  const { data: user } = result;
  if (user.mustChangePassword) redirect("/cambiar-contrasena");
  if (user.role !== "admin") redirect(ROLE_HOME[user.role]);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground md:flex-row">
      <AdminSidebar userName={`${user.name} ${user.lastName}`} />
      <div className="ml-14 flex min-w-0 flex-1 flex-col md:ml-0">
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        <AppFooter />
      </div>
    </div>
  );
}

function AdminFallback() {
  return (
    <div className="flex min-h-screen flex-col bg-background md:flex-row">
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
      <main className="ml-14 min-w-0 flex-1 p-4 sm:p-6 lg:p-8 md:ml-0">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="mt-2 h-4 w-96 max-w-full" />
        <div className="mt-6 grid gap-4 xl:grid-cols-2">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      </main>
    </div>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-background">
      <Suspense fallback={<AdminFallback />}>
        <AdminGuard>{children}</AdminGuard>
      </Suspense>
    </div>
  );
}
