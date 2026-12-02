import { FileTextIcon, ShieldCheckIcon } from "@phosphor-icons/react/dist/ssr";

export function PublicFeatureList() {
  return (
    <ul className="flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:gap-8">
      <li className="flex items-center justify-center gap-2">
        <FileTextIcon
          aria-hidden="true"
          className="size-4 text-muted-foreground"
          weight="regular"
        />
        Tus facturas en un solo lugar
      </li>
      <li className="flex items-center justify-center gap-2">
        <ShieldCheckIcon
          aria-hidden="true"
          className="size-4 text-muted-foreground"
          weight="regular"
        />
        Acceso privado y protegido
      </li>
    </ul>
  );
}
