import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";

import { MemberSidebar } from "@/components/layout/member-chrome";
import { AppFooter } from "@/components/layout/app-footer";
import { Skeleton } from "@/components/ui/skeleton";

import { getCurrentUser } from "@/core/services/auth/getCurrentUser.service";
import { ROLE_HOME } from "@/core/types/auth/signIn.types";

async function PortalGuard({ children }: { children: ReactNode }) {
  const result = await getCurrentUser();

  if (!result.ok) {
    if (result.code === "UNAUTHORIZED") redirect("/login");
    if (result.code === "FORBIDDEN") redirect("/");
    throw new Error("No se pudo obtener el usuario actual");
  }

  const { data: user } = result;
  if (user.mustChangePassword) redirect("/cambiar-contrasena");
  if (user.role !== "member") redirect(ROLE_HOME[user.role]);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground md:flex-row">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-background focus:px-4 focus:py-2 focus:text-foreground focus:ring-2 focus:ring-ring">
        Saltar al contenido principal
      </a>
      <MemberSidebar userName={`${user.name} ${user.lastName}`} />
      <div className="ml-14 flex min-w-0 flex-1 flex-col md:ml-0">
        <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        <AppFooter />
      </div>
    </div>
  );
}

function PortalFallback() {
  return (
    <div className="flex min-h-screen flex-col bg-background md:flex-row">
      <aside className="fixed inset-y-0 left-0 z-10 flex w-14 flex-col items-center gap-3 border-r border-sidebar-border bg-sidebar p-2 md:sticky md:inset-y-auto md:left-auto md:top-0 md:h-screen md:w-64 md:items-stretch md:p-4">
        <Skeleton className="size-9 md:h-10 md:w-full" />
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton
              key={index}
              className="size-7 md:h-7 md:w-full"
            />
          ))}
        </div>
      </aside>
      <main id="main-content" tabIndex={-1} className="ml-14 min-w-0 flex-1 p-4 sm:p-6 lg:p-8 md:ml-0">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="mt-2 h-4 w-96 max-w-full" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      </main>
    </div>
  );
}

export default function PortalLayout({ children }: LayoutProps<"/portal">) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-zinc-50">
      <Suspense fallback={<PortalFallback />}>
        <PortalGuard>{children}</PortalGuard>
      </Suspense>
    </div>
  );
}
