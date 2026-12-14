-- =====================================================================
-- Demo data: nine fictional workplace AI use cases.
--
-- Run manually in the Supabase SQL editor (it runs as the database owner,
-- so it can set status and manager_comment directly). This is NOT a
-- migration and is not run by `supabase db push`.
--
-- Safety:
--   * Owner: the single profile named "Demo Manager" with role 'manager'.
--     If there are zero or several such profiles, or the role is wrong,
--     the script stops with an error and changes nothing.
--   * Departments are looked up by name; if any is missing it stops.
--   * Insert-only: no existing row is updated or deleted, so existing
--     entries (including Katerina's "Draft LinkedIn captions") are kept.
--   * Safe to run twice: each entry is inserted only if Demo Manager does
--     not already have an entry with the same title.
--   * Runs as one statement: if anything fails, nothing is inserted.
-- =====================================================================

do $$
declare
  demo_matches int;
  demo_role    text;
  demo_id      uuid;
  missing      text;
  inserted     int;
begin
  -- 1. Identify Demo Manager uniquely ------------------------------------
  select count(*) into demo_matches
  from public.profiles
  where lower(trim(full_name)) = 'demo manager';

  if demo_matches = 0 then
    raise exception 'No profile named "Demo Manager" found. Sign up that user (or set profiles.full_name) first. Nothing was inserted.';
  elsif demo_matches > 1 then
    raise exception '% profiles are named "Demo Manager", so the owner is ambiguous. Rename the extras first. Nothing was inserted.', demo_matches;
  end if;

  select id, role into demo_id, demo_role
  from public.profiles
  where lower(trim(full_name)) = 'demo manager';

  if demo_role <> 'manager' then
    raise exception 'The "Demo Manager" profile has role %, not manager. Nothing was inserted.', demo_role;
  end if;

  -- 2. Check the departments exist ----------------------------------------
  select string_agg(name, ', ') into missing
  from unnest(array['Finance', 'HR', 'IT', 'Operations', 'Sales']) as needed(name)
  where not exists (select 1 from public.departments d where d.name = needed.name);

  if missing is not null then
    raise exception 'Missing departments: %. Nothing was inserted.', missing;
  end if;

  -- 3. Insert the entries that don't exist yet ----------------------------
  insert into public.use_cases
    (user_id, title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment)
  select demo_id, s.title, s.problem, s.ai_tool, d.id, s.hours, s.status, s.comment
  from (values
    -- In use (3) — these are the only hours the Dashboard totals
    ('Summarise supplier invoice discrepancies',
     'Accounts payable spends time comparing supplier invoices with purchase orders line by line. AI lists the mismatched quantities and prices so the team only checks the flagged lines.',
     'Claude', 'Finance', 1.5::numeric, 'In use',
     'Approved for all suppliers. Keep the human sign-off before payment.'),

    ('Draft first-round interview questions',
     'Recruiters write new screening questions for every vacancy. AI drafts role-specific questions from the job description, which the recruiter edits before the interview.',
     'ChatGPT', 'HR', 2::numeric, 'In use',
     'Rolled out to the recruiting team.'),

    ('Explain error messages in helpdesk tickets',
     'First-line support often escalates tickets because error messages are hard to interpret. AI explains the error in plain language and suggests the first troubleshooting steps.',
     'Copilot', 'IT', 0.75::numeric, 'In use',
     'Useful for first-line support. Do not paste passwords or customer data.'),

    -- Testing (3)
    ('Turn shift handover notes into checklists',
     'Handover notes between warehouse shifts are free text and easy to misread. AI converts them into a short checklist of open tasks for the next shift.',
     'Gemini', 'Operations', 1::numeric, 'Testing',
     'Piloting with the night shift for four weeks.'),

    ('Personalise follow-up emails after product demos',
     'Sales reps write each post-demo follow-up email from scratch. AI drafts a personalised email from the rep''s demo notes, ready to review and send.',
     'ChatGPT', 'Sales', 3::numeric, 'Testing',
     'Testing with three reps. Check tone before sending.'),

    ('Categorise expense report comments',
     'Finance reviewers read every expense comment to choose a cost category. AI suggests the category so reviewers only confirm or correct it.',
     'Copilot', 'Finance', 1.25::numeric, 'Testing',
     null),

    -- Idea (2) — new entries start without a manager comment
    ('Generate test data for internal tools',
     'Developers create realistic but fake test data by hand for each internal tool. AI could generate safe sample records that match each table''s format.',
     'Claude', 'IT', 2.5::numeric, 'Idea',
     null),

    ('Summarise sales call notes into CRM updates',
     'Reps type call summaries into the CRM after every customer call. AI could turn rough notes into a structured CRM update with next steps.',
     'Gemini', 'Sales', 1.5::numeric, 'Idea',
     null),

    -- Rejected (1)
    ('Auto-answer payroll policy questions',
     'HR answers the same payroll policy questions by email every week. An AI assistant would reply to employees automatically.',
     'Other', 'HR', 4::numeric, 'Rejected',
     'Rejected: payroll answers need HR review. Consider an FAQ page instead.')
  ) as s(title, problem, ai_tool, department, hours, status, comment)
  join public.departments d on d.name = s.department
  where not exists (
    select 1 from public.use_cases u
    where u.user_id = demo_id and u.title = s.title
  );

  get diagnostics inserted = row_count;
  raise notice 'Demo data: inserted % new entries for Demo Manager (% already existed).', inserted, 9 - inserted;
end;
$$;

-- Show Demo Manager's sample entries.
select u.title, d.name as department, u.ai_tool, u.hours_saved_per_week, u.status
from public.use_cases u
join public.departments d on d.id = u.department_id
join public.profiles p on p.id = u.user_id
where lower(trim(p.full_name)) = 'demo manager'
order by u.status, d.name, u.title;
