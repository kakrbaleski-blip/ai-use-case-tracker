// Dashboard metrics. Pure functions: no React and no Supabase, so they can be
// checked with plain Node (see .claude/skills/new-dashboard-card/SKILL.md).
//
// Each row: { status, ai_tool, department_id, hours } where `hours` is
// hours_saved_per_week as a decimal string (loaded with ::text).

import { STATUSES } from './constants.js'

export const IN_USE = 'In use'

// ---------------------------------------------------------------------------
// Exact decimal helpers. hours_saved_per_week is an unbounded numeric, so
// values are added as scaled BigInts instead of JavaScript floats
// (0.1 + 0.2 is exactly 0.3 here).
// ---------------------------------------------------------------------------

function splitDecimal(value) {
  const text = String(value ?? '0').trim() || '0'
  if (!/^\d+(\.\d+)?$/.test(text)) throw new Error(`Not a non-negative decimal: ${text}`)
  const [whole, fraction = ''] = text.split('.')
  return { whole, fraction }
}

function toScaled(value, scale) {
  const { whole, fraction } = splitDecimal(value)
  return BigInt(whole + fraction.padEnd(scale, '0'))
}

function fromScaled(scaled, scale) {
  if (scale === 0) return scaled.toString()
  const digits = scaled.toString().padStart(scale + 1, '0')
  const whole = digits.slice(0, -scale)
  const fraction = digits.slice(-scale).replace(/0+$/, '')
  return fraction ? `${whole}.${fraction}` : whole
}

// Sum decimal strings exactly. Empty input gives '0'.
export function sumDecimals(values) {
  const list = [...values]
  const scale = Math.max(0, ...list.map((v) => splitDecimal(v).fraction.length))
  const total = list.reduce((acc, v) => acc + toScaled(v, scale), 0n)
  return fromScaled(total, scale)
}

// Compare two decimal strings: negative, zero or positive, like a sort comparator.
export function compareDecimals(a, b) {
  const scale = Math.max(splitDecimal(a).fraction.length, splitDecimal(b).fraction.length)
  const diff = toScaled(a, scale) - toScaled(b, scale)
  return diff < 0n ? -1 : diff > 0n ? 1 : 0
}

export function formatDecimalHours(value) {
  return `${value} h/week`
}

// ---------------------------------------------------------------------------
// Metrics
// ---------------------------------------------------------------------------

const isInUse = (row) => row.status === IN_USE

// Counts: only entries with status "In use".
// Total weekly hours saved across all departments, exact decimals.
export function totalHoursInUse(rows) {
  return sumDecimals(rows.filter(isInUse).map((row) => row.hours))
}

// Counts: only entries with status "In use".
// Weekly hours per department. Every department appears, with '0' if it has
// no In use entries. Sorted by hours (high to low), then name.
export function hoursByDepartmentInUse(rows, departments) {
  const inUse = rows.filter(isInUse)
  return departments
    .map((d) => ({
      id: d.id,
      name: d.name,
      hours: sumDecimals(inUse.filter((row) => row.department_id === d.id).map((row) => row.hours)),
      entries: inUse.filter((row) => row.department_id === d.id).length,
    }))
    .sort((a, b) => compareDecimals(b.hours, a.hours) || a.name.localeCompare(b.name))
}

// Counts: all entries, every status.
// Number of entries in each of the four statuses, in workflow order, with 0
// for statuses that have no entries.
export function countByStatus(rows) {
  return STATUSES.map((status) => ({
    status,
    count: rows.filter((row) => row.status === status).length,
  }))
}

// Counts: all entries, every status.
// AI tools ranked by number of entries (most first), ties by name. Only
// tools that appear in at least one entry are listed.
export function rankAiTools(rows) {
  const counts = new Map()
  for (const row of rows) counts.set(row.ai_tool, (counts.get(row.ai_tool) ?? 0) + 1)
  return [...counts]
    .map(([tool, count]) => ({ tool, count }))
    .sort((a, b) => b.count - a.count || a.tool.localeCompare(b.tool))
}
