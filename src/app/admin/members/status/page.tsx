import { AdminOptionPage } from "@/features/admin/components/admin-option-page";
import { MEMBER_ACTIONS } from "@/features/admin/admin-navigation";

export default function MemberStatusPage() {
  return (
    <AdminOptionPage
      title={MEMBER_ACTIONS.status.label}
      description={MEMBER_ACTIONS.status.description}
    />
  );
}
