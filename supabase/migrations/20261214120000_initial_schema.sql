-- =====================================================================
-- Initial schema: departments, profiles, use_cases
--
-- Permission model (see CLAUDE.md):
--   * Row Level Security (RLS) decides WHICH ROWS a user can touch.
--   * Column-level GRANTs decide WHICH COLUMNS a user can write.
--     Signed-in users can never write `status` or `manager_comment`
--     directly, and can never write `profiles.role`.
--   * Managers change `status` / `manager_comment` only through
--     the SECURITY DEFINER function public.review_use_case().
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------

create table public.departments (
  id         bigint generated always as identity primary key,
  name       text not null unique check (length(trim(name)) > 0),
  created_at timestamptz not null default now()
);

create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  full_name     text,
  role          text not null default 'employee'
                check (role in ('employee', 'manager')),
  department_id bigint references public.departments (id) on delete set null,
  created_at    timestamptz not null default now()
);

create table public.use_cases (
  id                   bigint generated always as identity primary key,
  user_id              uuid not null default auth.uid()
                       references public.profiles (id) on delete cascade,
  title                text not null check (length(trim(title)) > 0),
  problem              text not null check (length(trim(problem)) > 0),
  ai_tool              text not null check (length(trim(ai_tool)) > 0),
  department_id        bigint not null
                       references public.departments (id) on delete restrict,
  hours_saved_per_week numeric(5, 1) not null
                       check (hours_saved_per_week >= 0),
  status               text not null default 'Idea'
                       check (status in ('Idea', 'Testing', 'In use', 'Rejected')),
  manager_comment      text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index use_cases_user_id_idx       on public.use_cases (user_id);
create index use_cases_status_idx        on public.use_cases (status);
create index use_cases_department_id_idx on public.use_cases (department_id);


-- ---------------------------------------------------------------------
-- 2. Helper functions and triggers
-- ---------------------------------------------------------------------

-- Is the current caller a manager?
-- SECURITY DEFINER so RLS policies can call it without recursing into
-- the profiles policies.
create function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'manager'
  );
$$;

-- Create a profile for every new sign-up. The role is never taken from
-- sign-up data, so it always falls back to the default 'employee'.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep use_cases.updated_at current. A BEFORE UPDATE row trigger fires on
-- every UPDATE, whoever runs it: employee edits and the manager review
-- inside review_use_case() (SECURITY DEFINER does not skip triggers).
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger use_cases_set_updated_at
  before update on public.use_cases
  for each row execute function public.set_updated_at();


-- ---------------------------------------------------------------------
-- 3. Review function (the ONLY way to change status / manager_comment)
-- ---------------------------------------------------------------------

create function public.review_use_case(
  p_use_case_id     bigint,
  p_status          text,
  p_manager_comment text
)
returns public.use_cases
language plpgsql
security definer
set search_path = ''
as $$
declare
  result public.use_cases;
begin
  if not public.is_manager() then
    raise exception 'Only managers can review use cases'
      using errcode = '42501';  -- insufficient_privilege
  end if;

  if p_status is null
     or p_status not in ('Idea', 'Testing', 'In use', 'Rejected') then
    raise exception 'Invalid status: %', p_status
      using errcode = '22023';  -- invalid_parameter_value
  end if;

  update public.use_cases
  set status          = p_status,
      manager_comment = nullif(trim(p_manager_comment), '')
  where id = p_use_case_id
  returning * into result;

  if not found then
    raise exception 'Use case % not found', p_use_case_id
      using errcode = 'P0002';  -- no_data_found
  end if;

  return result;
end;
$$;


-- ---------------------------------------------------------------------
-- 4. Privileges
--    Supabase grants ALL on new public tables/functions to anon and
--    authenticated by default. Start from nothing, then add back only
--    what each role needs.
-- ---------------------------------------------------------------------

revoke all on public.departments, public.profiles, public.use_cases
  from anon, authenticated;

-- departments: read-only for signed-in users.
grant select on public.departments to authenticated;

-- profiles: read, and update only name and department (never role).
-- No INSERT: rows are created by the sign-up trigger.
grant select on public.profiles to authenticated;
grant update (full_name, department_id) on public.profiles to authenticated;

-- use_cases: employees may write only the employee fields.
-- user_id, status and manager_comment are filled by their defaults
-- (auth.uid(), 'Idea', null) and cannot be sent by the client.
grant select, delete on public.use_cases to authenticated;
grant insert (title, problem, ai_tool, department_id, hours_saved_per_week)
  on public.use_cases to authenticated;
grant update (title, problem, ai_tool, department_id, hours_saved_per_week)
  on public.use_cases to authenticated;

-- Functions: callable only by signed-in users (not anon, not PUBLIC).
revoke execute on function public.is_manager()                         from public, anon;
revoke execute on function public.review_use_case(bigint, text, text)  from public, anon;
revoke execute on function public.handle_new_user()                    from public, anon, authenticated;
revoke execute on function public.set_updated_at()                     from public, anon, authenticated;
grant  execute on function public.is_manager()                         to authenticated;
grant  execute on function public.review_use_case(bigint, text, text)  to authenticated;


-- ---------------------------------------------------------------------
-- 5. Row Level Security
-- ---------------------------------------------------------------------

alter table public.departments enable row level security;
alter table public.profiles    enable row level security;
alter table public.use_cases   enable row level security;

-- departments ---------------------------------------------------------
create policy "Signed-in users can read departments"
  on public.departments for select
  to authenticated
  using (true);

-- profiles ------------------------------------------------------------
create policy "Users read own profile; managers read all"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select public.is_manager()));

create policy "Users update own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- use_cases -----------------------------------------------------------
create policy "Owners read own entries; managers read all"
  on public.use_cases for select
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()));

create policy "Users create own entries as Idea"
  on public.use_cases for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'Idea'
    and manager_comment is null
  );

create policy "Owners update own entries"
  on public.use_cases for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Owners delete own entries"
  on public.use_cases for delete
  to authenticated
  using (user_id = (select auth.uid()));


-- ---------------------------------------------------------------------
-- 6. Data
-- ---------------------------------------------------------------------

-- Backfill profiles for anyone who signed up before this migration.
insert into public.profiles (id, full_name)
select id, nullif(trim(raw_user_meta_data ->> 'full_name'), '')
from auth.users
on conflict (id) do nothing;

-- Starter departments (edit this list before running if needed).
insert into public.departments (name) values
  ('Finance'),
  ('HR'),
  ('IT'),
  ('Marketing'),
  ('Operations'),
  ('Sales');
