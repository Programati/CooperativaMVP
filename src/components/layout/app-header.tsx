import Link from "next/link";

import { AppNav } from "./app-nav";
import { ThemeToggle } from "./theme-toggle";

export function AppHeader() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-background px-6 py-3 text-foreground">
      <Link href="/" className="text-sm font-semibold tracking-tight">
        CooperativaMVP
      </Link>
      <div className="flex items-center gap-3">
        <AppNav />
        <ThemeToggle />
      </div>
    </header>
  );
}
