const STATUS_CLASS = {
  Idea: 'status-idea',
  Testing: 'status-testing',
  'In use': 'status-in-use',
  Rejected: 'status-rejected',
}

export function StatusBadge({ status }) {
  return <span className={`badge ${STATUS_CLASS[status] ?? ''}`}>{status}</span>
}
