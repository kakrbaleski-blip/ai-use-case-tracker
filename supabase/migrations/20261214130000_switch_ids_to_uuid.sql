-- =====================================================================
-- Switch integer IDs to uuid, preserving existing data.
--
--   departments.id            bigint -> uuid  (gen_random_uuid())
--   profiles.department_id    bigint -> uuid  (remapped to new dept ids)
--   use_cases.department_id   bigint -> uuid  (remapped to new dept ids)
--   use_cases.id              bigint -> uuid  (gen_random_uuid())
--   review_use_case(...)      first argument bigint -> uuid
--
-- Unchanged: profiles.id and use_cases.user_id (already uuid).
--
-- Every existing row gets a new random uuid. Department links are copied
-- across by matching on the old integer id before it is dropped.
-- Run as one transaction (supabase db push and the SQL editor both do),
-- so if any step fails nothing is changed.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Departments: add new uuid ids next to the old ones
-- ---------------------------------------------------------------------

alter table public.departments
  add column new_id uuid not null default gen_random_uuid();


-- ---------------------------------------------------------------------
-- 2. Copy department links across to new uuid columns
-- ---------------------------------------------------------------------

alter table public.profiles  add column new_department_id uuid;
alter table public.use_cases add column new_department_id uuid;

update public.profiles p
set new_department_id = d.new_id
from public.departments d
where p.department_id = d.id;

update public.use_cases u
set new_department_id = d.new_id
from public.departments d
where u.department_id = d.id;

-- Stop if any link failed to copy.
do $$
begin
  if exists (select 1 from public.profiles
             where department_id is not null and new_department_id is null)
  or exists (select 1 from public.use_cases
             where department_id is not null and new_department_id is null)
  then
    raise exception 'Department remapping incomplete; aborting migration';
  end if;
end;
$$;


-- ---------------------------------------------------------------------
-- 3. Swap the department columns
-- ---------------------------------------------------------------------

alter table public.profiles  drop constraint profiles_department_id_fkey;
alter table public.use_cases drop constraint use_cases_department_id_fkey;

-- Dropping these also drops use_cases_department_id_idx and the
-- column-level grants on department_id (re-added in step 6).
alter table public.profiles  drop column department_id;
alter table public.use_cases drop column department_id;

alter table public.departments drop constraint departments_pkey;
alter table public.departments drop column id;
alter table public.departments rename column new_id to id;
alter table public.departments add primary key (id);

alter table public.profiles  rename column new_department_id to department_id;
alter table public.use_cases rename column new_department_id to department_id;
alter table public.use_cases alter column department_id set not null;

alter table public.profiles
  add constraint profiles_department_id_fkey
  foreign key (department_id) references public.departments (id)
  on delete set null;

alter table public.use_cases
  add constraint use_cases_department_id_fkey
  foreign key (department_id) references public.departments (id)
  on delete restrict;

create index use_cases_department_id_idx on public.use_cases (department_id);


-- ---------------------------------------------------------------------
-- 4. use_cases.id: bigint -> uuid (nothing references it)
-- ---------------------------------------------------------------------

-- The review function takes the old bigint id; drop it first and
-- recreate it with a uuid argument in step 5.
drop function public.review_use_case(bigint, text, text);

alter table public.use_cases
  add column new_id uuid not null default gen_random_uuid();
alter table public.use_cases drop constraint use_cases_pkey;
alter table public.use_cases drop column id;
alter table public.use_cases rename column new_id to id;
alter table public.use_cases add primary key (id);


-- ---------------------------------------------------------------------
-- 5. Recreate the review function with a uuid argument
--    (same logic as the original migration)
-- ---------------------------------------------------------------------

create function public.review_use_case(
  p_use_case_id     uuid,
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

revoke execute on function public.review_use_case(uuid, text, text) from public, anon;
grant  execute on function public.review_use_case(uuid, text, text) to authenticated;


-- ---------------------------------------------------------------------
-- 6. Restore column-level grants lost when department_id was dropped.
--    Table-level grants (select, delete) and RLS policies are unchanged;
--    no policy refers to the id or department_id columns.
-- ---------------------------------------------------------------------

grant update (department_id) on public.profiles  to authenticated;
grant insert (department_id) on public.use_cases to authenticated;
grant update (department_id) on public.use_cases to authenticated;
