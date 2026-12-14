# AI Use Case Tracker

An academy project. Employees record how they use AI at work, and a manager reviews their entries.

- **Frontend:** Vite + React (JavaScript)
- **Backend:** Supabase (Postgres, Auth, Row Level Security)
- **Hosting:** Netlify, deployed automatically from the GitHub `main` branch

## Project rules

### Roles
- Every new user starts as an **employee**. A database trigger creates their `profiles` row with `role = 'employee'`.
- Only the project administrator can make someone a **manager**, by editing the role in the Supabase dashboard (SQL editor or Table editor). The app has no UI for changing roles, and users can never change their own role.

### Employees
- Can create, view, edit and delete **their own** entries only.
- Each entry records: title, the problem it solves, the AI tool, the department, and hours saved per week.
- New entries always start with the status **Idea**.
- Can read the status and the manager's comment on their own entries, but cannot change either.

### Managers
- Can view all entries.
- Can filter entries by status and by department.
- Can set the status to **Idea**, **Testing**, **In use** or **Rejected**, and leave a comment.
- Managers have a **Dashboard** (`/dashboard`) built from the live `use_cases` rows:
  - Total weekly hours saved, and weekly hours by department: **only entries with status In use**, decimals kept exactly (no rounding).
  - Count of entries in each of the four statuses, and AI tools ranked by number of entries: **all entries, every status**.
  - Empty data shows 0 (every status and department is listed), never a blank.
- Review and Dashboard are manager-only pages behind the `RequireManager` guard. The header shows them only to managers.

### Security
- Permissions are enforced **in Supabase**, not just in the UI. Hiding a button in React does not count as protection.
- Enable Row Level Security on **every** table, with no exceptions.
- Protect the manager-only fields (`status` and `manager_comment`) in the database, so an employee who calls the API directly still cannot change them.
- **Before writing the RLS / permissions migration, explain the options to the project owner and wait for a decision.** Options to compare include: column-level `GRANT`s, a `BEFORE UPDATE` trigger that rejects or resets changes to manager-only fields, a `SECURITY DEFINER` RPC for manager reviews, and moving review data into a separate table.
- The frontend uses **only the public browser key** (Supabase's publishable/anon key), stored in `VITE_SUPABASE_ANON_KEY`. The secret or service-role key must never appear in frontend code, in Netlify's frontend env vars, or in the repo.

## Database

All schema changes go in `supabase/migrations/` as timestamped SQL files. Do not change the schema by hand in the dashboard without also adding a migration.

### `departments`
| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` PK | default `gen_random_uuid()` |
| `name` | `text` | unique, not null |
| `created_at` | `timestamptz` | default `now()` |

Readable by any signed-in user. Changed only by the administrator, through migrations or seed data.

### `profiles`
| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` PK | references `auth.users(id)` on delete cascade |
| `full_name` | `text` | |
| `role` | `text` | `'employee'` or `'manager'`, default `'employee'`, not null |
| `department_id` | `uuid` | references `departments(id)`, nullable |
| `created_at` | `timestamptz` | default `now()` |

The row is created by a trigger on `auth.users` insert. Users can read their own profile, and managers can read all profiles (so they can show entry owners' names). Users may update their own `full_name` and `department_id`, but never `role`.

### `use_cases`
| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` PK | default `gen_random_uuid()` |
| `user_id` | `uuid` | references `profiles(id)` on delete cascade, not null, defaults to `auth.uid()` |
| `title` | `text` | not null |
| `problem` | `text` | the problem it solves, not null |
| `ai_tool` | `text` | not null |
| `department_id` | `uuid` | references `departments(id)`, not null |
| `hours_saved_per_week` | `numeric` | not null, `>= 0`; any decimals, no upper limit |
| `status` | `text` | one of `'Idea'`, `'Testing'`, `'In use'`, `'Rejected'`; default `'Idea'`; **manager-only** |
| `manager_comment` | `text` | nullable; **manager-only** |
| `created_at` | `timestamptz` | default `now()` |
| `updated_at` | `timestamptz` | default `now()`, kept current by a trigger |

Access rules, enforced with RLS:
- Employees: `select`, `insert`, `update` and `delete` rows where `user_id = auth.uid()`. Inserts always get status `Idea`. Updates cannot touch the manager-only fields.
- Managers: `select` all rows, and update only the manager-only fields.
- Role checks use a `SECURITY DEFINER` helper (for example `public.is_manager()`) so policies don't recurse on `profiles`.

## Planned folder structure

```
ai-use-case-tracker/
├── CLAUDE.md
├── README.md
├── .env.example              # blank variable names only (committed)
├── .env                      # real values (git-ignored, never committed)
├── .gitignore
├── index.html
├── package.json
├── vite.config.js
├── netlify.toml              # build command, publish dir
├── public/
│   └── _redirects            # SPA fallback: /* /index.html 200
├── src/
│   ├── main.jsx
│   ├── App.jsx               # routes
│   ├── lib/
│   │   ├── supabase.js       # single Supabase client (URL + anon key)
│   │   ├── constants.js      # AI_TOOLS, STATUSES
│   │   ├── useCases.js       # insert/update/delete/review helpers
│   │   └── dashboardMetrics.js # pure metric functions + exact decimal sums
│   ├── context/
│   │   ├── auth-context.js   # AuthContext + useAuth() hook
│   │   └── AuthProvider.jsx  # session + profile (role), signUp/signIn/signOut
│   ├── components/           # shared UI: UseCaseForm, ReviewForm, StatCard, StatusBadge, route guards
│   ├── hooks/                # useDepartments, useOwnUseCase
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── SignUp.jsx        # full name, email, password
│   │   ├── MyUseCases.jsx    # own entries, newest first, edit/delete
│   │   ├── NewUseCase.jsx    # /use-cases/new
│   │   ├── UseCaseDetail.jsx # /use-cases/:id (view + delete)
│   │   ├── EditUseCase.jsx   # /use-cases/:id/edit
│   │   ├── ReviewUseCases.jsx # /review (managers): all entries, status +
│   │   │                     # department filters, review via review_use_case()
│   │   └── Dashboard.jsx     # /dashboard (managers): hours, status counts, AI tool ranking
│   └── styles/
├── supabase/
│   ├── config.toml
│   ├── migrations/           # timestamped SQL migrations
│   └── seed.sql              # sample departments
└── .claude/
    └── skills/
        └── new-dashboard-card/
            └── SKILL.md      # how to add a dashboard metric (define, calculate, zero state, verify)
```

## Environment variables

`.env.example` (committed, values left blank):
```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_DEMO_MANAGER_EMAIL=
VITE_DEMO_MANAGER_PASSWORD=
```

- `VITE_SUPABASE_URL` holds the project URL.
- `VITE_SUPABASE_ANON_KEY` holds the public browser key (the publishable/anon key). It is safe in the browser only because RLS protects the data.
- `VITE_DEMO_MANAGER_EMAIL` / `VITE_DEMO_MANAGER_PASSWORD` are the dedicated demo manager account shown on the login page for graders. They are **public** (displayed on the page and bundled into the JavaScript), so use them only for a throwaway demo account, never a real one. If either is blank, the Demo manager section is hidden.

- `.env` must be listed in `.gitignore`. Never commit real values.
- Set the same two variables in Netlify: Site settings → Environment variables.

## Local development

```bash
# Requires Node.js (installed user-only in ~/.local/node, on PATH via ~/.zshrc)
npm install              # install dependencies
cp .env.example .env     # then fill in the URL and anon key
npm run dev              # start Vite dev server (http://localhost:5173)
npm run build            # production build to dist/
npm run preview          # serve the production build locally
npm run lint             # oxlint (Vite's default linter)

# Supabase CLI
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase migration new <name>   # creates supabase/migrations/<timestamp>_<name>.sql
npx supabase db push                # apply migrations to the linked project
npx supabase start                  # optional: local Supabase stack (needs Docker)
npx supabase db reset               # optional: rebuild local DB from migrations + seed
```

## Git and deployment workflow

- `main` must always be deployable, because Netlify deploys every push to it.
- Each feature gets its own branch (for example `feat/auth`, `feat/use-case-crud`, `feat/manager-dashboard`) and a GitHub pull request into `main`. Never commit directly to `main`.
- Before opening a PR, run `npm run build` and `npm run lint`, and make sure they pass.
- Netlify settings: build command `npm run build`, publish directory `dist`, plus the SPA fallback redirect `/* /index.html 200` in `public/_redirects` (Vite copies it into `dist/`).
- Apply database migrations (`supabase db push`) before merging any frontend change that depends on them.

## Planned steps

1. CLAUDE.md (this file)
2. Scaffold Vite + React, Supabase client, `.env.example`, `.gitignore`, `netlify.toml`
3. Database: explain the permission options, get a decision, then write the migrations and seed data
4. Auth: sign up / sign in, profile loading, role-based routing
5. Employee entries: create, list, edit, delete, with read-only status and comment
6. Manager review page (`/review`): all entries, status + department filters, review through `review_use_case()`.
7. Manager dashboard (`/dashboard`): built with the project skill `.claude/skills/new-dashboard-card/SKILL.md`. **Use that skill whenever you add or change a dashboard metric.**
8. Deploy to Netlify and do an end-to-end permissions check with an employee account and a manager account
