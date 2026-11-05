export function formatDate(date: string | null): string {
  if (!date) return 'Not set'
  // Contract dates have no time zone; UTC keeps the calendar day unchanged.
  const parsedDate = new Date(`${date}T00:00:00Z`)
  if (Number.isNaN(parsedDate.getTime())) return 'Not set'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  }).format(parsedDate)
}
