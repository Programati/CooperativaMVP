import Link from "next/link";

import { AppNav } from "./app-nav";

export function AppHeader() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-white px-6 py-3 text-zinc-950">
      <Link href="/" className="text-sm font-semibold tracking-tight">
        CooperativaMVP
      </Link>
      <AppNav />
    </header>
  );
}
