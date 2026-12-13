// Normalizes the backend's paginated list envelope:
// { items: [...], pagination: { page, limit, total, totalPages } }
export function normalizeList(data) {
  const d = data || {}
  const items = d.items || d.complaints || d.tasks || d.users || d.notifications || (Array.isArray(d) ? d : [])
  const pagination = d.pagination || {}
  return {
    items: Array.isArray(items) ? items : [],
    page: pagination.page || 1,
    totalPages: pagination.totalPages || pagination.pages || 1,
    total: pagination.total ?? items.length,
    unreadCount: d.unreadCount,
  }
}
