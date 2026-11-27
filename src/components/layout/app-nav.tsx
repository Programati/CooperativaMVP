import Link from "next/link";

export function AppNav() {
  return (
    <nav aria-label="Navegación principal" className="flex items-center gap-2">
      <Link
        href="/login"
        className="rounded-md px-3 py-2 text-sm font-medium text-zinc-900 transition-colors hover:text-zinc-950"
      >
        Ir a la plataforma
      </Link>
    </nav>
  );
}
