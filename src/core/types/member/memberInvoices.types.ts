export type MemberInvoiceItem = {
  id: string;
  period: string;
  invoice_number: string;
};

export type MemberInvoicesData =
  | { hasMembership: false; invoices: [] }
  | { hasMembership: true; invoices: MemberInvoiceItem[] };
