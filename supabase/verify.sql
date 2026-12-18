select 'scenarios_published' k, count(*) from public.scenarios where status='published'
union all select 'certifications', count(*) from public.certifications
union all select 'ux_progress', count(*) from pg_indexes where indexname='ux_progress'
union all select 'ux_misc', count(*) from pg_indexes where indexname='ux_misc'
union all select 'trigger_on_auth_users', count(*) from pg_trigger where tgname='on_auth_user_created'
union all select 'rls_tables', count(*) from pg_tables where schemaname='public' and rowsecurity;
