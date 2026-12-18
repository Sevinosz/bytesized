create extension if not exists pgcrypto;
create table if not exists public.profiles(
 id uuid primary key references auth.users on delete cascade,
 display_name text, role text not null default 'learner' check (role in ('learner','reviewer','admin')),
 created_at timestamptz default now());
create table if not exists public.certifications(
 code text primary key, name text not null, active boolean default true, sort int default 0);
create table if not exists public.scenarios(
 id uuid primary key default gen_random_uuid(),
 cert_code text not null references public.certifications(code),
 slug text not null, title text not null, kind text not null check (kind in ('log','command','policy')),
 payload jsonb not null, schema_version int not null default 1,
 status text not null default 'draft' check (status in ('draft','published','archived')),
 version int not null default 1, reviewed_by uuid references auth.users, reviewed_at timestamptz,
 updated_at timestamptz default now(), unique(cert_code,slug));
create table if not exists public.domain_discussions(
 id uuid primary key default gen_random_uuid(), cert_code text references public.certifications(code),
 domain text, user_id uuid references auth.users default auth.uid(), body text not null, created_at timestamptz default now());
create table if not exists public.user_progress(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users default auth.uid(),
 scenario_id uuid not null references public.scenarios on delete cascade,
 attempts int default 0, correct int default 0, confidence smallint, ease real default 2.3,
 interval_days real default 0, due_at timestamptz default now(), last_seen timestamptz, updated_at timestamptz default now());
create unique index if not exists ux_progress on public.user_progress(user_id,scenario_id);
create table if not exists public.user_misconceptions(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users default auth.uid(),
 cert_code text not null, misconception_tag text not null, miss_count int default 1, strength real default 1, last_miss timestamptz default now());
create unique index if not exists ux_misc on public.user_misconceptions(user_id,cert_code,misconception_tag);
create table if not exists public.user_checkpoints(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users default auth.uid(),
 scenario_id uuid not null references public.scenarios on delete cascade, state jsonb not null, updated_at timestamptz default now(),
 unique(user_id,scenario_id));
create table if not exists public.content_meta(id int primary key default 1, content_version bigint default 1);
insert into public.content_meta(id) values(1) on conflict do nothing;

create or replace function public.bump_content_version() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if tg_op='UPDATE' then new.version=old.version+1; end if;
 update public.content_meta set content_version=content_version+1 where id=1;
 new.updated_at=now(); return new;
end $$;
drop trigger if exists trg_scn_bump on public.scenarios;
create trigger trg_scn_bump before insert or update on public.scenarios for each row execute function public.bump_content_version();

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into public.profiles(id,display_name) values(new.id,split_part(new.email,'@',1)) on conflict(id) do nothing; return new; end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.my_role() returns text language sql stable security definer set search_path=public as $$
 select role from profiles where id=auth.uid() $$;
create or replace function public.is_staff() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from profiles where id=auth.uid() and role in ('admin','reviewer')) $$;

alter table public.profiles enable row level security;
alter table public.certifications enable row level security;
alter table public.scenarios enable row level security;
alter table public.domain_discussions enable row level security;
alter table public.user_progress enable row level security;
alter table public.user_misconceptions enable row level security;
alter table public.user_checkpoints enable row level security;
alter table public.content_meta enable row level security;

drop policy if exists p_prof_r on public.profiles; create policy p_prof_r on public.profiles for select using (id=auth.uid() or public.is_staff());
drop policy if exists p_prof_u on public.profiles; create policy p_prof_u on public.profiles for update using (id=auth.uid()) with check (id=auth.uid() and role=public.my_role());
drop policy if exists p_cert_r on public.certifications; create policy p_cert_r on public.certifications for select using (active or public.is_staff());
drop policy if exists p_cert_w on public.certifications; create policy p_cert_w on public.certifications for all using (public.is_staff()) with check (public.is_staff());
drop policy if exists p_scn_r on public.scenarios; create policy p_scn_r on public.scenarios for select using (status='published' or public.is_staff());
drop policy if exists p_scn_w on public.scenarios; create policy p_scn_w on public.scenarios for all using (public.is_staff()) with check (public.is_staff());
drop policy if exists p_dd_r on public.domain_discussions; create policy p_dd_r on public.domain_discussions for select using (auth.role()='authenticated');
drop policy if exists p_dd_w on public.domain_discussions; create policy p_dd_w on public.domain_discussions for insert with check (user_id=auth.uid());
drop policy if exists p_meta_r on public.content_meta; create policy p_meta_r on public.content_meta for select using (true);
do $$ declare t text; begin foreach t in array array['user_progress','user_misconceptions','user_checkpoints'] loop
 execute format('drop policy if exists own_%1$s on public.%1$s; create policy own_%1$s on public.%1$s for all using (user_id=auth.uid()) with check (user_id=auth.uid())',t);
end loop; end $$;
