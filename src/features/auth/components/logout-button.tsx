"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { SignOutIcon } from "@phosphor-icons/react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { signOutAction } from "@/actions/auth/logout.action";

export function LogoutButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      const result = await signOutAction();

      if (!result.ok) {
        toast.error(result.error.message);
        return;
      }

      queryClient.clear();
      router.replace("/login");
      router.refresh();
    });
  }

  const label = isPending ? "Saliendo..." : "Salir";

  return (
    <Button
      variant="outline"
      size="sm"
      className={compact ? "w-7 gap-0 px-0 md:w-auto md:gap-2 md:px-2.5" : "gap-2"}
      onClick={handleClick}
      disabled={isPending}
      aria-label={compact ? label : undefined}
      title={compact ? label : undefined}
    >
      <SignOutIcon data-icon="inline-start" weight="regular" />
      <span className={compact ? "hidden md:inline" : undefined}>{label}</span>
    </Button>
  );
}
