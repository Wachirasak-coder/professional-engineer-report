-- Lets a signed-in user delete everything this app stores about them.
-- The auth.users row is kept because the sign-in is shared with other apps on this Supabase project.
create or replace function public.professional_report_delete_my_data()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode = '28000'; end if;
  delete from public.per_reports where user_id = auth.uid();
  delete from public.per_metric_exports where user_id = auth.uid();
  delete from public.per_metric_users where user_id = auth.uid();
end;
$$;

revoke all on function public.professional_report_delete_my_data() from public;
revoke execute on function public.professional_report_delete_my_data() from anon;
grant execute on function public.professional_report_delete_my_data() to authenticated;
