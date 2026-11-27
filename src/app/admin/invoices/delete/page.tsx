import { AdminOptionPage } from "@/features/admin/components/admin-option-page";
import { INVOICE_ACTIONS } from "@/features/admin/admin-navigation";

export default function DeleteInvoicePage() {
  return (
    <AdminOptionPage
      title={INVOICE_ACTIONS.delete.label}
      description={INVOICE_ACTIONS.delete.description}
    />
  );
}
