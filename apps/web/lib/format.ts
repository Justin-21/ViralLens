export function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
}
export function timeAgo(date: string) {
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86400000)
  return days < 1
    ? 'Added today'
    : days === 1
      ? 'Added yesterday'
      : `Added ${days} days ago`
}
