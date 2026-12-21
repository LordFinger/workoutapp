-- Schema reference for the Supabase nutrition inbox (already applied to the live project).
create table public.nutrition_logs (
  source_id text primary key check (length(source_id) between 1 and 150),
  user_id uuid references auth.users(id) on delete cascade,
  log_date date not null,
  meal text not null check (meal in ('Breakfast','Lunch','Dinner','Snack')),
  title text not null check (length(title) between 1 and 150),
  kcal numeric(8,2) not null check (kcal >= 0),
  p numeric(8,2) not null check (p >= 0),
  c numeric(8,2) not null check (c >= 0),
  f numeric(8,2) not null check (f >= 0),
  estimated boolean not null default true,
  created_at timestamptz not null default now()
);
comment on column public.nutrition_logs.user_id is 'NULL marks an unassigned admin-only inbox entry; assign explicitly after verifying the owner account.';
create index nutrition_logs_owner_date_idx on public.nutrition_logs(user_id,log_date);
alter table public.nutrition_logs enable row level security;
revoke all on public.nutrition_logs from public, anon, authenticated;
grant select on public.nutrition_logs to authenticated;
create policy nutrition_owner_read on public.nutrition_logs for select to authenticated using ((select auth.uid()) = user_id);
