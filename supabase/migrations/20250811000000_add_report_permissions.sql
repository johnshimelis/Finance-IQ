-- report_permissions table
create table if not exists public.report_permissions (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.saved_reports(id) on delete cascade,
  grantee_user_id uuid null,
  grantee_email text null,
  role text not null check (role in ('owner','editor','viewer')) default 'viewer',
  can_share boolean,
  can_download boolean,
  can_manage_settings boolean,
  created_at timestamptz not null default now()
);

-- unique constraints to prevent duplicates
create unique index if not exists report_permissions_report_user_unique on public.report_permissions(report_id, grantee_user_id) where grantee_user_id is not null;
create unique index if not exists report_permissions_report_email_unique on public.report_permissions(report_id, grantee_email) where grantee_email is not null;

-- add is_public to saved_reports if missing
alter table public.saved_reports add column if not exists is_public boolean default false;

-- RLS (assumes saved_reports already has RLS configured)
-- For report_permissions, you likely want: owner can read/write their rows for their reports
-- Adjust these policies to your environment/security model as needed
alter table public.report_permissions enable row level security;

create policy if not exists rp_owner_manage on public.report_permissions
  for all using (
    exists (
      select 1 from public.saved_reports sr
      where sr.id = report_permissions.report_id and sr.user_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.saved_reports sr
      where sr.id = report_permissions.report_id and sr.user_id = auth.uid()
    )
  ); 