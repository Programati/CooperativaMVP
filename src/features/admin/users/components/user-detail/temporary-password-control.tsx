import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { KeyIcon } from "@phosphor-icons/react";
import { toast } from "sonner";

import { reissueTemporaryPasswordAction } from "@/actions/users/reissueTemporaryPassword.action";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { UserDetail } from "@/core/types/users/getUser.types";

type TemporaryPasswordControlProps = {
  user: UserDetail;
  onActionErrorChange: (error: string | null) => void;
  onTemporaryPasswordChange: (password: string | null) => void;
};

export function TemporaryPasswordControl({
  user,
  onActionErrorChange,
  onTemporaryPasswordChange,
}: TemporaryPasswordControlProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleReissuePassword() {
    onActionErrorChange(null);
    onTemporaryPasswordChange(null);

    startTransition(async () => {
      const result = await reissueTemporaryPasswordAction({
        userId: user.id,
      });

      if (!result.ok) {
        onActionErrorChange(result.error.message);
        return;
      }

      onTemporaryPasswordChange(result.data.temporaryPassword);
      toast.success("Contraseña temporal reemitida.");
      router.refresh();
    });
  }

  return (
    <Button
      type="button"
      variant="outline"
      disabled={isPending}
      onClick={handleReissuePassword}
    >
      {isPending ? (
        <Spinner data-icon="inline-start" />
      ) : (
        <KeyIcon data-icon="inline-start" />
      )}
      Reemitir contraseña temporal
    </Button>
  );
}
