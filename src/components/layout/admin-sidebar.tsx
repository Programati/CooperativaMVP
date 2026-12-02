"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BuildingsIcon,
  ListIcon,
  SquaresFourIcon,
  XIcon,
} from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ADMIN_SECTIONS_WITH_ICONS } from "@/features/admin/admin-icons";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export function AdminSidebar({ userName }: { userName: string }) {
  const pathname = usePathname();
  const [isExpanded, setIsExpanded] = useState(false);
  const initial = userName.trim().charAt(0).toUpperCase() || "A";

  function closeOnMobile() {
    setIsExpanded(false);
  }

  return (
    <>
      {isExpanded && (
        <button
          type="button"
          aria-label="Cerrar menú de navegación"
          className="fixed inset-0 z-30 bg-background/70 backdrop-blur-[1px] md:hidden"
          onClick={closeOnMobile}
        />
      )}

      <aside
        aria-label="Navegación administrativa"
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex h-dvh flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 md:sticky md:inset-y-auto md:left-auto md:top-0 md:z-auto md:h-screen md:w-64 md:shrink-0 md:transition-none",
          isExpanded ? "w-64" : "w-14",
        )}
      >
        <div
          className={cn(
            "flex border-b border-sidebar-border py-3",
            isExpanded
              ? "items-center justify-between gap-2 px-4"
              : "flex-col items-center gap-2 px-1 md:flex-row md:justify-start md:gap-3 md:px-4",
          )}
        >
          <Link
            href="/admin"
            onClick={closeOnMobile}
            className={cn(
              "flex min-w-0 items-center",
              isExpanded
                ? "gap-3"
                : "justify-center md:justify-start md:gap-3",
            )}
          >
            <div className="grid size-9 shrink-0 place-items-center bg-sidebar-primary text-sidebar-primary-foreground">
              <BuildingsIcon
                aria-hidden="true"
                className="size-5"
                weight="regular"
              />
            </div>
            <div
              className={cn(
                "min-w-0",
                isExpanded ? "block" : "hidden md:block",
              )}
            >
              <p className="truncate text-sm font-semibold">CooperativaMVP</p>
              <p className="text-xs text-muted-foreground">Administración</p>
            </div>
          </Link>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0 md:hidden"
            aria-label={isExpanded ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={isExpanded}
            aria-controls="admin-navigation"
            onClick={() => setIsExpanded((expanded) => !expanded)}
          >
            {isExpanded ? (
              <XIcon data-icon="inline-start" weight="regular" />
            ) : (
              <ListIcon data-icon="inline-start" weight="regular" />
            )}
          </Button>
        </div>

        <div className={cn("px-1 pt-2", isExpanded ? "px-3 md:px-4" : "md:px-4")}>
          <ThemeToggle />
        </div>

        <nav
          id="admin-navigation"
          aria-label="Acciones administrativas"
          className={cn(
            "flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto py-3",
            isExpanded
              ? "px-3 md:px-4"
              : "items-stretch px-1 md:px-4",
          )}
        >
          <div className="flex flex-col gap-2">
            <p
              className={cn(
                "text-xs font-medium text-muted-foreground",
                isExpanded ? "px-2" : "sr-only md:not-sr-only md:px-2",
              )}
            >
              General
            </p>
            <Button
              render={<Link href="/admin" onClick={closeOnMobile} />}
              nativeButton={false}
              variant={pathname === "/admin" ? "default" : "ghost"}
              size="sm"
              className={cn(
                "w-full",
                isExpanded
                  ? "justify-start"
                  : "justify-center px-0 md:justify-start md:px-2",
              )}
              aria-label="Panel de control"
              aria-current={pathname === "/admin" ? "page" : undefined}
              title="Panel de control"
            >
              <SquaresFourIcon
                data-icon={isExpanded ? "inline-start" : undefined}
                weight="regular"
              />
              <span className={cn(isExpanded ? "inline" : "hidden md:inline")}>
                Panel de control
              </span>
            </Button>
          </div>

          {ADMIN_SECTIONS_WITH_ICONS.map((section) => (
            <section key={section.label} className="flex flex-col gap-2">
              <h2
                className={cn(
                  "text-xs font-medium text-muted-foreground",
                  isExpanded ? "px-2" : "sr-only md:not-sr-only md:px-2",
                )}
              >
                {section.label}
              </h2>
              <div className="flex flex-col gap-1">
                {section.actions.map(({ href, label, icon: Icon }) => {
                  const isActive = pathname === href;

                  return (
                    <Button
                      key={href}
                      render={
                        <Link href={href} onClick={closeOnMobile} />
                      }
                      nativeButton={false}
                      variant={isActive ? "default" : "ghost"}
                      size="sm"
                      className={cn(
                        "w-full",
                        isExpanded
                          ? "justify-start"
                          : "justify-center px-0 md:justify-start md:px-2",
                      )}
                      aria-label={label}
                      aria-current={isActive ? "page" : undefined}
                      title={label}
                    >
                      <Icon
                        data-icon={isExpanded ? "inline-start" : undefined}
                        weight="regular"
                      />
                      <span
                        className={cn(
                          isExpanded ? "inline" : "hidden md:inline",
                        )}
                      >
                        {label}
                      </span>
                    </Button>
                  );
                })}
              </div>
            </section>
          ))}
        </nav>

        <div
          className={cn(
            "flex border-t border-sidebar-border py-3",
            isExpanded
              ? "items-center justify-between gap-3 px-4"
              : "flex-col items-center gap-2 px-1 md:flex-row md:justify-between md:gap-3 md:px-4",
          )}
        >
          <div
            className={cn(
              "flex min-w-0 items-center gap-3",
              isExpanded
                ? ""
                : "justify-center md:justify-start",
            )}
          >
            <div
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center bg-sidebar-accent text-sm font-semibold text-sidebar-accent-foreground"
            >
              {initial}
            </div>
            <div
              className={cn(
                "min-w-0",
                isExpanded ? "block" : "hidden md:block",
              )}
            >
              <p className="truncate text-xs font-medium">{userName}</p>
              <p className="text-xs text-muted-foreground">Administrador</p>
            </div>
          </div>
          <LogoutButton compact={!isExpanded} />
        </div>
      </aside>
    </>
  );
}
