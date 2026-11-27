import { AdminOptionPage } from "@/features/admin/components/admin-option-page";
import { INVOICE_ACTIONS } from "@/features/admin/admin-navigation";

export default function DownloadInvoicePage() {
  return (
    <AdminOptionPage
      title={INVOICE_ACTIONS.download.label}
      description={INVOICE_ACTIONS.download.description}
    />
  );
}
