import Link from "next/link";
import {
  ArrowRightIcon,
  ReceiptIcon,
  UserCircleIcon,
} from "@phosphor-icons/react/dist/ssr";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const PORTAL_SECTIONS = [
  {
    href: "/portal/invoices",
    title: "Mis facturas",
    description: "Consulta tus facturas y descarga los archivos PDF.",
    icon: ReceiptIcon,
  },
  {
    href: "/portal/profile",
    title: "Mi perfil",
    description: "Revisa tus datos personales y de socio.",
    icon: UserCircleIcon,
  },
] as const;

export default function PortalPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">Portal del socio</p>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Bienvenido
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Desde aquí puedes consultar la información de tu cuenta y acceder a
          tus facturas. Tus datos personales son de solo lectura.
        </p>
      </header>

      <section
        aria-label="Secciones del portal"
        className="grid gap-4 sm:grid-cols-2"
      >
        {PORTAL_SECTIONS.map(({ href, title, description, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Card className="h-full transition-colors group-hover:bg-muted/40">
              <CardHeader>
                <Icon
                  aria-hidden="true"
                  className="size-6 text-muted-foreground"
                  weight="regular"
                />
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
              <CardContent className="flex items-center justify-between text-sm font-medium">
                <span>Ir a la sección</span>
                <ArrowRightIcon
                  aria-hidden="true"
                  className="size-4 transition-transform group-hover:translate-x-1"
                  weight="regular"
                />
              </CardContent>
            </Card>
          </Link>
        ))}
      </section>
    </div>
  );
}
