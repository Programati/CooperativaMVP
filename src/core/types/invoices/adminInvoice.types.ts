export type AdminInvoiceDetails = {
  invoiceId: string;
  invoiceNumber: string;
  memberNumber: string;
  documentNumber: string;
  period: string;
  amount: number | null;
};

export type AdminInvoiceDownloadData = {
  url: string;
};

export type DeleteInvoiceData = {
  invoiceId: string;
};
