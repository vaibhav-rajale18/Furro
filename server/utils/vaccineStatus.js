export function status(due, today) {
  if (!due) return "COMPLETED";
  if (due < today) return "OVERDUE";
  return Date.parse(due) - Date.parse(today) <= 30 * 86400000
    ? "DUE_SOON"
    : "UPCOMING";
}
