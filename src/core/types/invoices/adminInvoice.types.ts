export type AdminInvoiceDetails = {
  invoiceId: string;
  invoiceNumber: string;
  memberNumber: string;
  documentNumber: string;
  period: string;
  amount: number | null;
  isPaid: boolean;
};

export type AdminInvoiceDownloadData = {
  url: string;
};

export type UpdateInvoicePaymentStatusData = {
  invoiceId: string;
  isPaid: boolean;
};

export type DeleteInvoiceData = {
  invoiceId: string;
};
