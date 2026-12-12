-- Remove the default Supabase anon role grants from this app's privileged RPCs.
revoke execute on function public.professional_report_register_user() from anon;
revoke execute on function public.professional_report_record_export(text, uuid) from anon;
revoke execute on function public.professional_report_get_admin_stats() from anon;
