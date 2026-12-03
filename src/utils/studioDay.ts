// The studio day is the Philippine (UTC+8) calendar day, matching pb_hooks/lib/numbering.js.
const HOUR = 3600000

/** YYYY-MM-DD of a moment in studio time. */
export function studioDay(at: Date = new Date()): string {
  return new Date(at.getTime() + 8 * HOUR).toISOString().slice(0, 10)
}

/** [start, end) of a studio day as PocketBase filter timestamps (UTC). */
export function dayRange(day: string): { from: string; to: string } {
  const start = Date.parse(`${day}T00:00:00Z`) - 8 * HOUR
  const fmt = (t: number) => new Date(t).toISOString().replace('T', ' ')
  return { from: fmt(start), to: fmt(start + 24 * HOUR) }
}
