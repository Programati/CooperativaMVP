import Link from "next/link";

import { LogoutButton } from "@/features/auth/components/logout-button";

export function AdminNav() {
  return (
    <nav aria-label="Navegación de administración">
      <Link
        href="/admin"
        className="rounded-md px-3 py-2 text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white"
      >
        Panel
      </Link>
    </nav>
  );
}

export function AdminHeader({ userName }: { userName: string }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-950 px-6 py-3 text-white">
      <Link
        href="/admin"
        className="text-sm font-semibold tracking-tight"
      >
        CooperativaMVP · Administración
      </Link>
      <div className="flex flex-wrap items-center gap-2 sm:gap-4">
        <AdminNav />
        <span className="hidden text-sm text-zinc-300 sm:inline">
          {userName}
        </span>
        <LogoutButton />
      </div>
    </header>
  );
}

export function AdminFooter() {
  return (
    <footer className="border-t border-zinc-800 bg-zinc-950 px-6 py-4 text-center text-xs text-zinc-400">
      Herramientas de gestión para el equipo administrador.
    </footer>
  );
}
