"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { signOutAction } from "@/actions/auth/logout.action";

export function LogoutButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      const result = await signOutAction();

      if (!result.ok) {
        toast.error(result.error.message);
        return;
      }

      router.replace("/login");
      router.refresh();
    });
  }

  return (
    <Button
      variant="outline"
      size="sm"
      className="gap-2 border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100 hover:text-zinc-950"
      onClick={handleClick}
      disabled={isPending}
    >
      <LogOut className="size-4" />
      {isPending ? "Cerrando..." : "Cerrar sesión"}
    </Button>
  );
}
