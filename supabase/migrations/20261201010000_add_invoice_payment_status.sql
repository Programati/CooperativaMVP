alter table public.invoices
  add column is_paid boolean not null default false;

grant insert (is_paid)
  on public.invoices to authenticated;

grant update (is_paid)
  on public.invoices to authenticated;
