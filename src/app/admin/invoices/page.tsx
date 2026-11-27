import { AdminOptionPage } from "@/features/admin/components/admin-option-page";
import { INVOICE_ACTIONS } from "@/features/admin/admin-navigation";

export default function InvoicesPage() {
  return (
    <AdminOptionPage
      title={INVOICE_ACTIONS.list.label}
      description={INVOICE_ACTIONS.list.description}
    />
  );
}
