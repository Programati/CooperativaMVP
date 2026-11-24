import Link from "next/link";

import { LogoutButton } from "@/features/auth/components/logout-button";

export function MemberNav() {
  return (
    <nav aria-label="Navegación del socio">
      <Link
        href="/portal"
        className="rounded-md px-3 py-2 text-sm font-medium text-emerald-100 transition-colors hover:bg-emerald-900 hover:text-white"
      >
        Mis facturas
      </Link>
    </nav>
  );
}

export function MemberHeader({ userName }: { userName: string }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-900 bg-emerald-950 px-6 py-3 text-white">
      <Link href="/portal" className="text-sm font-semibold tracking-tight">
        CooperativaMVP · Portal del socio
      </Link>
      <div className="flex flex-wrap items-center gap-2 sm:gap-4">
        <MemberNav />
        <span className="hidden text-sm text-emerald-100 sm:inline">
          {userName}
        </span>
        <LogoutButton />
      </div>
    </header>
  );
}

export function MemberFooter() {
  return (
    <footer className="border-t border-emerald-200 bg-white px-6 py-4 text-center text-xs text-zinc-500">
      Consulta tus facturas de forma simple y segura.
    </footer>
  );
}
