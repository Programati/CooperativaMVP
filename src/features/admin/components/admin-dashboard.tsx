"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ADMIN_SECTIONS_WITH_ICONS,
  ArrowRightIcon,
} from "@/features/admin/admin-icons";

export function AdminDashboard() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-lg font-semibold tracking-tight">
          Panel de control
        </h1>
        <p className="text-sm text-muted-foreground">
          Selecciona una operación para gestionar usuarios, socios o facturas.
        </p>
      </header>

      <section
        aria-label="Operaciones administrativas"
        className="grid gap-4 xl:grid-cols-3"
      >
        {ADMIN_SECTIONS_WITH_ICONS.map((section) => {
          const Icon = section.icon;

          return (
            <Card key={section.label}>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Icon
                    aria-hidden="true"
                    className="size-4"
                    weight="regular"
                  />
                  <CardTitle>{section.label}</CardTitle>
                </div>
                <CardDescription>{section.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {section.actions.map((action) => (
                  <Button
                    key={action.href}
                    render={<Link href={action.href} />}
                    nativeButton={false}
                    variant={
                      "destructive" in action && action.destructive
                        ? "destructive"
                        : "outline"
                    }
                    size="sm"
                    className="w-full justify-between"
                  >
                    {action.label}
                    <ArrowRightIcon data-icon="inline-end" weight="regular" />
                  </Button>
                ))}
              </CardContent>
            </Card>
          );
        })}
      </section>
    </div>
  );
}
