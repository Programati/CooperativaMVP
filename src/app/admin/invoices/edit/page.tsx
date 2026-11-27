import { AdminOptionPage } from "@/features/admin/components/admin-option-page";
import { INVOICE_ACTIONS } from "@/features/admin/admin-navigation";

export default function EditInvoicePage() {
  return (
    <AdminOptionPage
      title={INVOICE_ACTIONS.edit.label}
      description={INVOICE_ACTIONS.edit.description}
    />
  );
}
