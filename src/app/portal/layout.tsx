import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";

import {
  MemberFooter,
  MemberHeader,
} from "@/components/layout/member-chrome";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/core/services/auth/getCurrentUser.service";
import { ROLE_HOME } from "@/core/types/auth/signIn.types";

// Valida sesión y rol dentro de Suspense (acceso a cookies en tiempo de request).
async function PortalGuard({ children }: { children: ReactNode }) {
  const result = await getCurrentUser();

  if (!result.ok) {
    if (result.code === "UNAUTHORIZED") redirect("/login");
    if (result.code === "FORBIDDEN") redirect("/");
    throw new Error("No se pudo obtener el usuario actual");
  }

  const { data: user } = result;
  if (user.role !== "member") redirect(ROLE_HOME[user.role]);

  return (
    <>
      <MemberHeader userName={user.lastName} />
      <main className="flex-1 px-6 py-8">{children}</main>
      <MemberFooter />
    </>
  );
}

function PortalFallback() {
  return (
    <>
      <header className="flex items-center justify-between border-b border-emerald-900 bg-emerald-950 px-6 py-3">
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-4 w-32" />
      </header>
      <main className="flex-1 px-6 py-8">
        <Skeleton className="h-8 w-64" />
      </main>
    </>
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
