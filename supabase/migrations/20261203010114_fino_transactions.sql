create table public.fino_transactions (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id uuid not null,
  spent_on date not null,
  label text not null check (char_length(btrim(label)) between 1 and 40),
  amount integer not null check (amount <> 0 and abs(amount::bigint) <= 1000000000),
  primary key (user_id, id)
);

create index fino_transactions_user_date
  on public.fino_transactions (user_id, spent_on desc, id);

alter table public.fino_transactions enable row level security;
revoke all on public.fino_transactions from anon, authenticated;
grant select on public.fino_transactions to authenticated;
grant insert (id, spent_on, label, amount) on public.fino_transactions to authenticated;

create policy "Read own FINO transactions" on public.fino_transactions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Insert own FINO transactions" on public.fino_transactions
  for insert to authenticated with check (user_id = (select auth.uid()));
