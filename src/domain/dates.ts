export const IST = 'Asia/Kolkata'

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME_RE = /^(\d{2}):(\d{2})$/

export function isIsoDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

export function isIsoTime(value: string): boolean {
  if (!TIME_RE.test(value)) return false
  const [h, min] = value.split(':').map(Number)
  return h >= 0 && h <= 23 && min >= 0 && min <= 59
}

/** Calendar date in India Standard Time for a given instant. */
export function istDate(instant: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: IST,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant)
}

export function istTime(instant: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: IST,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(instant)
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function addCalendarDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  const yy = dt.getUTCFullYear()
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(dt.getUTCDate()).padStart(2, '0')
  return `${yy}-${mm}-${dd}`
}

/**
 * Add calendar months. If the day does not exist in the target month,
 * use the last day of that month (31 Jan + 1 month = 28/29 Feb).
 */
export function addCalendarMonths(isoDate: string, months: number): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const total = y * 12 + (m - 1) + months
  const year = Math.floor(total / 12)
  const month = (total % 12) + 1
  const day = Math.min(d, daysInMonth(year, month))
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function compareIsoDate(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

export function daysBetween(from: string, to: string): number {
  const [fy, fm, fd] = from.split('-').map(Number)
  const [ty, tm, td] = to.split('-').map(Number)
  const start = Date.UTC(fy, fm - 1, fd)
  const end = Date.UTC(ty, tm - 1, td)
  return Math.round((end - start) / 86400000)
}

/** Instant for an IST wall-clock date and time. IST is UTC+05:30 with no daylight saving. */
export function istWallToUtc(isoDate: string, isoTime: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number)
  const [hh, mm] = isoTime.split(':').map(Number)
  return new Date(Date.UTC(y, m - 1, d, hh, mm) - (5 * 60 + 30) * 60 * 1000)
}

/** Indian numeric date, day/month/year. */
export function formatDisplayDate(isoDate: string, _lang?: 'en' | 'hi'): string {
  if (!isIsoDate(isoDate)) return isoDate
  const [y, m, d] = isoDate.split('-')
  return `${d}/${m}/${y}`
}

export function formatTimelineWhen(at: string): string {
  if (isIsoDate(at)) return formatDisplayDate(at)
  const parsed = new Date(at)
  if (!Number.isNaN(parsed.getTime())) return formatDisplayDate(istDate(parsed))
  return at
}

/** Accept DD/MM/YYYY or YYYY-MM-DD. Empty stays empty. Invalid returns null. */
export function parseIndianDate(input: string): string | null {
  const value = input.trim()
  if (!value) return ''
  if (isIsoDate(value)) return value
  const match = value.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/)
  if (!match) return null
  const iso = `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`
  return isIsoDate(iso) ? iso : null
}

export function uid(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 10)
  return `${prefix}_${Date.now().toString(36)}_${rand}`
}
