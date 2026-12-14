---
name: new-dashboard-card
description: Add or change a metric card on the manager Dashboard (src/pages/Dashboard.jsx) of the AI Use Case Tracker. Use when asked for a new dashboard number, total, count, breakdown or ranking, or when changing how an existing dashboard metric is calculated.
---

# Add a dashboard metric card

The manager Dashboard (`/dashboard`) shows metrics calculated from the real
`use_cases` rows in Supabase. Every metric follows the same four steps so the
numbers stay correct and consistent. Work through them in order.

## Where things live

| File | Role |
|---|---|
| `src/lib/dashboardMetrics.js` | Pure metric functions and decimal helpers. No React, no Supabase, so they can be checked with plain Node. |
| `src/pages/Dashboard.jsx` | Loads rows once, calls the metric functions, renders cards and tables. Manager-only via the existing `RequireManager` guard in `src/App.jsx`. |
| `src/components/StatCard.jsx` | One labelled number. Use it for single-value metrics. |

The Dashboard loads every entry once (managers can read all rows through
RLS). Each row has: `id`, `status`, `ai_tool`, `department_id`,
`departments.name`, and `hours` (the `hours_saved_per_week` value **as text**,
see step 2).

## Step 1: Define which entries count

Before writing code, write down the rule in one sentence, then put that
sentence as a comment above the metric function. Decide:

- **Statuses:** all entries, or only some? Project rule from CLAUDE.md: any
  *hours saved* metric counts **only `status === 'In use'`**. Counts and
  rankings of entries count **all statuses** unless the request says otherwise.
- **Grouping:** a single number, or one value per department / status / tool?
- **Known categories:** if the groups are a fixed list (the four statuses, the
  departments table), every group must appear, even with no entries.

Filter with a named constant or helper (for example `IN_USE`), never a
repeated string literal.

## Step 2: Calculate the metric

Add an exported pure function to `src/lib/dashboardMetrics.js` that takes the
rows (and any category list) and returns plain data.

- **Hours must keep their decimals exactly.** `hours_saved_per_week` is an
  unbounded Postgres `numeric`. Load it as text (`hours:hours_saved_per_week::text`)
  and add values with `sumDecimals()`, which uses BigInt so 0.1 + 0.2 is
  exactly 0.3. Never add hours with `+` on JavaScript numbers, and never round.
- **Counts** are plain integers (`rows.filter(...).length`).
- **Sort** breakdowns and rankings deterministically: by value descending,
  then by name ascending for ties. Compare decimal strings with
  `compareDecimals()`, not `Number()`.

## Step 3: Display it, with zero when there is no data

- Single values go in a `StatCard`; breakdowns and rankings go in a simple
  `<table>` inside a `.card`.
- **Empty data shows zero, never a blank, `NaN`, or a hidden card.**
  - Totals: `sumDecimals([])` returns `'0'`; show `0 h/week`.
  - Fixed categories (statuses, departments): show every category with `0`.
  - Open-ended lists (AI tools): show one row saying "No entries yet."
- Format hours with `formatDecimalHours()` so the unit is consistent.
- Label the card with what it counts, including the status rule, for
  example "Hours saved per week (In use only)".

## Step 4: Verify the result

1. **Build and lint:** `npm run build` and `npm run lint` must pass.
2. **Function check with Node** (no test framework needed). From the repo root:
   ```bash
   node --input-type=module -e "
   import * as m from './src/lib/dashboardMetrics.js'
   // call the new function with: an empty array, rows in other statuses,
   // decimals such as '0.1' and '0.2', and a value like '200'
   "
   ```
   Confirm: empty input gives zero, excluded statuses are ignored, and
   decimals are exact.
3. **Cross-check against the database** in the Supabase SQL editor, with the
   same rule written as SQL. For example, for total hours:
   ```sql
   select coalesce(sum(hours_saved_per_week), 0)
   from public.use_cases
   where status = 'In use';
   ```
   The Dashboard must show the same number.
4. **Change the data and watch it move:** as a manager, use the Review page to
   move an entry into (or out of) the counted statuses, reload the Dashboard,
   and confirm the metric changes by exactly that entry's value.
5. **Permissions:** the Dashboard stays behind `RequireManager`; an employee
   opening `/dashboard` is sent back to My use cases.

Report which metric was added, the counting rule from step 1, and the results
of the checks in step 4.
