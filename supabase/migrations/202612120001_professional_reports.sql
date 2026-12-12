-- Per-user reports and aggregate-only admin statistics.
create table if not exists public.per_reports (
  user_id uuid primary key references auth.users(id) on delete cascade,
  report jsonb not null check (jsonb_typeof(report) = 'object'),
  updated_at timestamptz not null default now()
);

alter table public.per_reports enable row level security;
revoke all on public.per_reports from anon, authenticated;
grant select, insert, update, delete on public.per_reports to authenticated;
drop policy if exists per_reports_owner_all on public.per_reports;
create policy per_reports_owner_all on public.per_reports
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create table if not exists public.per_metric_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.per_metric_exports (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id uuid not null,
  kind text not null check (kind in ('all', 'profile', 'works', 'statement', 'outstanding')),
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)
);
create table if not exists public.per_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.per_metric_users enable row level security;
alter table public.per_metric_exports enable row level security;
alter table public.per_admins enable row level security;
revoke all on public.per_metric_users, public.per_metric_exports, public.per_admins from anon, authenticated;

create or replace function public.professional_report_register_user()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode = '28000'; end if;
  insert into public.per_metric_users(user_id) values (auth.uid()) on conflict do nothing;
end;
$$;

create or replace function public.professional_report_record_export(p_kind text, p_event_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode = '28000'; end if;
  if p_kind not in ('all', 'profile', 'works', 'statement', 'outstanding') then
    raise exception 'invalid export kind' using errcode = '22023';
  end if;
  insert into public.per_metric_exports(user_id, event_id, kind)
  values (auth.uid(), p_event_id, p_kind) on conflict do nothing;
end;
$$;

create or replace function public.professional_report_get_admin_stats()
returns table(users_count bigint, exports_count bigint)
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists (select 1 from public.per_admins a where a.user_id = auth.uid()) then
    raise exception 'admin access required' using errcode = '42501';
  end if;
  return query select
    (select count(*) from public.per_metric_users),
    (select count(*) from public.per_metric_exports);
end;
$$;

revoke all on function public.professional_report_register_user() from public;
revoke all on function public.professional_report_record_export(text, uuid) from public;
revoke all on function public.professional_report_get_admin_stats() from public;
grant execute on function public.professional_report_register_user() to authenticated;
grant execute on function public.professional_report_record_export(text, uuid) to authenticated;
grant execute on function public.professional_report_get_admin_stats() to authenticated;

-- After the first administrator signs in, grant access to aggregate counts only:
-- insert into public.per_admins(user_id) values ('SUPABASE_AUTH_USER_UUID');
