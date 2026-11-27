import { AdminOptionPage } from "@/features/admin/components/admin-option-page";
import { INVOICE_ACTIONS } from "@/features/admin/admin-navigation";

export default function CreateInvoicePage() {
  return (
    <AdminOptionPage
      title={INVOICE_ACTIONS.create.label}
      description={INVOICE_ACTIONS.create.description}
    />
  );
}
