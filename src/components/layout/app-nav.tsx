import Link from "next/link";

export function AppNav() {
  return (
    <nav aria-label="Navegación principal" className="flex items-center gap-2">
      <Link
        href="/login"
        className="rounded-md px-3 py-2 text-sm font-medium text-foreground transition-colors hover:text-foreground"
      >
        Ir a la plataforma
      </Link>
    </nav>
  );
}
