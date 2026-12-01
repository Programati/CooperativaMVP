export type CreateInvoiceData = {
  invoiceId: string;
  memberId: string;
  invoiceNumber: string;
  amount: number;
  isPaid: boolean;
  period: string;
};
