import { supabase } from './supabase'

export const AI_TOOLS = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']

export const STATUSES = ['Idea', 'Testing', 'In use', 'Rejected']

// Columns an employee may read on their own entries.
export const USE_CASE_COLUMNS =
  'id, user_id, title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment, created_at, updated_at, departments(name)'

// Only these columns are sent on insert/update. The database grants
// employees write access to exactly these; user_id, status and
// manager_comment come from database defaults (signed-in user, 'Idea', null).
function toRow(values) {
  return {
    title: values.title.trim(),
    problem: values.problem.trim(),
    ai_tool: values.aiTool,
    department_id: values.departmentId,
    hours_saved_per_week: Number(values.hours),
  }
}

export function createUseCase(values) {
  return supabase.from('use_cases').insert(toRow(values)).select('id').single()
}

export async function updateUseCase(id, values) {
  const { data, error } = await supabase
    .from('use_cases')
    .update(toRow(values))
    .eq('id', id)
    .select('id')
  if (error) return { error }
  // RLS hides rows you don't own, so an update can quietly match nothing.
  if (!data.length) return { error: { message: 'Entry not found, or you can only edit your own entries.' } }
  return { error: null }
}

export async function deleteUseCase(id) {
  const { data, error } = await supabase
    .from('use_cases')
    .delete()
    .eq('id', id)
    .select('id')
  if (error) return { error }
  if (!data.length) return { error: { message: 'Entry not found, or you can only delete your own entries.' } }
  return { error: null }
}

// Manager review: the only way to change status and manager_comment.
// The database function checks that the caller is a manager and updates
// only those two fields. It returns the updated use_cases row.
export function reviewUseCase(id, status, managerComment) {
  return supabase.rpc('review_use_case', {
    p_use_case_id: id,
    p_status: status,
    p_manager_comment: managerComment,
  })
}

export function confirmDelete(title) {
  return window.confirm(`Delete “${title}”? This cannot be undone.`)
}

export function formatHours(value) {
  const n = Number(value)
  return `${n} h/week`
}
