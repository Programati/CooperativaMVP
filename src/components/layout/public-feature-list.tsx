"use client";

import { FileTextIcon, ShieldCheckIcon } from "@phosphor-icons/react";

export function PublicFeatureList() {
  return (
    <ul className="flex flex-col gap-3 text-sm text-zinc-600 sm:flex-row sm:gap-8">
      <li className="flex items-center justify-center gap-2">
        <FileTextIcon
          aria-hidden="true"
          className="size-4 text-zinc-500"
          weight="regular"
        />
        Tus facturas en un solo lugar
      </li>
      <li className="flex items-center justify-center gap-2">
        <ShieldCheckIcon
          aria-hidden="true"
          className="size-4 text-zinc-500"
          weight="regular"
        />
        Acceso privado y protegido
      </li>
    </ul>
  );
}
