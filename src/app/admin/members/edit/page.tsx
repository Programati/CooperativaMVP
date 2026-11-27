import { AdminOptionPage } from "@/features/admin/components/admin-option-page";
import { MEMBER_ACTIONS } from "@/features/admin/admin-navigation";

export default function EditMemberPage() {
  return (
    <AdminOptionPage
      title={MEMBER_ACTIONS.edit.label}
      description={MEMBER_ACTIONS.edit.description}
    />
  );
}
