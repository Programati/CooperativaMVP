export type MemberInvoiceItem = {
  id: string;
  period: string;
  invoice_number: string;
  amount: number | null;
  is_paid: boolean;
};

export type MemberInvoicesData =
  | { hasMembership: false; invoices: [] }
  | { hasMembership: true; invoices: MemberInvoiceItem[] };
