import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { UserCheckIcon, UserMinusIcon } from "@phosphor-icons/react";

import { changeUserStatusAction } from "@/actions/users/changeUserStatus.action";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { UserDetail } from "@/core/types/users/getUser.types";

type AccountStatusControlProps = {
  user: UserDetail;
  onActionErrorChange: (error: string | null) => void;
  onMutationSuccess: () => Promise<void>;
};

export function AccountStatusControl({
  user,
  onActionErrorChange,
  onMutationSuccess,
}: AccountStatusControlProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleToggleStatus() {
    onActionErrorChange(null);
    const nextStatus = user.status === "inactive" ? "active" : "inactive";

    startTransition(async () => {
      const result = await changeUserStatusAction({
        userId: user.id,
        status: nextStatus,
      });

      if (!result.ok) {
        onActionErrorChange(result.error.message);
        return;
      }

      await onMutationSuccess();
      toast.success(
        nextStatus === "active"
          ? "Usuario activado correctamente."
          : "Usuario desactivado correctamente.",
      );
      router.refresh();
    });
  }

  return (
    <Button
      type="button"
      variant={user.status === "inactive" ? "default" : "outline"}
      disabled={isPending}
      onClick={handleToggleStatus}
    >
      {isPending ? (
        <Spinner data-icon="inline-start" />
      ) : user.status === "inactive" ? (
        <UserCheckIcon data-icon="inline-start" />
      ) : (
        <UserMinusIcon data-icon="inline-start" />
      )}
      {user.status === "inactive" ? "Activar usuario" : "Desactivar usuario"}
    </Button>
  );
}
