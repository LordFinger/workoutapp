create table public.journal_sections (
 user_id uuid not null references auth.users(id) on delete cascade,
 log_date date not null,
 section text not null check (section in ('gym','quick','food','water','sleep','body')),
 payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 524288),
 revision bigint not null default 1 check (revision > 0),
 updated_at timestamptz not null default now(),
 primary key (user_id,log_date,section)
);
alter table public.journal_sections enable row level security;
revoke all on public.journal_sections from public, anon, authenticated;
grant select,insert,update on public.journal_sections to authenticated;
create policy journal_read_own on public.journal_sections for select to authenticated using ((select auth.uid())=user_id);
create policy journal_insert_own on public.journal_sections for insert to authenticated with check ((select auth.uid())=user_id);
create policy journal_update_own on public.journal_sections for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
comment on table public.journal_sections is 'Private per-day journal sections with optimistic revisions; no photos. Empty objects are deletion markers.';