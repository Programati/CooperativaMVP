import { Badge } from "@/components/ui/badge";
import type { UserListItem } from "@/core/types/users/listUsers.types";

const STATUS_LABELS: Record<UserListItem["status"], string> = {
  pending: "Pendiente",
  active: "Activo",
  inactive: "De baja",
};

export function UserStatusBadge({ status }: { status: UserListItem["status"] }) {
  const variant =
    status === "active"
      ? "default"
      : status === "inactive"
        ? "destructive"
        : "secondary";

  return <Badge variant={variant}>{STATUS_LABELS[status]}</Badge>;
}
