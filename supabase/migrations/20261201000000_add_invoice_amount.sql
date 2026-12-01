alter table public.invoices
  add column amount numeric(12, 2),
  add constraint invoices_amount_positive
    check (amount is null or amount > 0);

grant insert (member_id, invoice_number, period, file_path, amount)
  on public.invoices to authenticated;
