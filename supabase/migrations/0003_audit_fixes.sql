-- Idempotent: safe whether or not an older 0001 was already applied.
create or replace function public.bump_content_version() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if tg_op='UPDATE' then new.version=old.version+1; end if;
 update public.content_meta set content_version=content_version+1 where id=1;
 new.updated_at=now(); return new;
end $$;
create or replace function public.my_role() returns text language sql stable security definer set search_path=public as $$
 select role from public.profiles where id=auth.uid() $$;
drop policy if exists p_prof_u on public.profiles;
create policy p_prof_u on public.profiles for update using (id=auth.uid()) with check (id=auth.uid() and role=public.my_role());
create index if not exists ix_dd_cert_created on public.domain_discussions(cert_code, created_at desc);
