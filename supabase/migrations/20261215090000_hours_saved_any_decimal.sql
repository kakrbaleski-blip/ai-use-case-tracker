-- =====================================================================
-- Let use_cases.hours_saved_per_week store any value of 0 or more,
-- with any number of decimal places (for example 2.25 or 200).
--
-- Before: numeric(5, 1)  -> one decimal place, at most 9999.9;
--                           2.25 was silently rounded to 2.3.
-- After:  numeric        -> exact decimal, no fixed precision or scale.
--
-- Existing data is preserved: every numeric(5, 1) value converts to
-- numeric unchanged. Unchanged: NOT NULL, the ">= 0" check constraint,
-- column-level grants and Row Level Security policies.
-- =====================================================================

alter table public.use_cases
  alter column hours_saved_per_week type numeric;
