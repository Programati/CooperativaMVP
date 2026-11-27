import { AdminOptionPage } from "@/features/admin/components/admin-option-page";
import { MEMBER_ACTIONS } from "@/features/admin/admin-navigation";

export default function MembersPage() {
  return (
    <AdminOptionPage
      title={MEMBER_ACTIONS.list.label}
      description={MEMBER_ACTIONS.list.description}
    />
  );
}
