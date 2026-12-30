import {
  addCalendarDays,
  addCalendarMonths,
  compareIsoDate,
  istDate,
  istWallToUtc,
  isIsoDate,
  isIsoTime,
} from './dates'

export const RULES_AMENDMENT_DATE = '2027-01-01'

export type DeadlineState = 'none' | 'upcoming' | 'due_today' | 'late'

export interface DeadlineView {
  kind: 'promised' | 'acknowledgement' | 'resolution'
  dueDate: string | null
  dueAtIso: string | null
  state: DeadlineState
  /** True when the 48-hour clock used a date-only fallback. */
  dateOnlyFallback: boolean
  note: string
}

export function amendmentInForce(onDate: string): boolean {
  return compareIsoDate(onDate, RULES_AMENDMENT_DATE) >= 0
}

/**
 * Promised refund date is late starting the next India calendar day.
 * The promised day itself is still "due today", not late.
 */
export function promisedDeadline(promisedDate: string, today: string): DeadlineView {
  if (!isIsoDate(promisedDate)) {
    return empty('promised', 'No promised refund date recorded.')
  }
  const cmp = compareIsoDate(today, promisedDate)
  const state: DeadlineState = cmp < 0 ? 'upcoming' : cmp === 0 ? 'due_today' : 'late'
  return {
    kind: 'promised',
    dueDate: promisedDate,
    dueAtIso: null,
    state,
    dateOnlyFallback: false,
    note: 'Late means the India calendar day after the promised date, if money is still owed.',
  }
}

/**
 * Rule 4(5) / Rule 6(4)(b): acknowledge within forty-eight hours of receipt.
 * If the complaint time is known, the deadline is exactly 48 hours later in IST.
 * If only the date is known, the case is not marked late until the India day
 * after the second calendar day following receipt, so a missing time does not
 * create a false alarm.
 */
export function acknowledgementDeadline(
  complaintDate: string,
  complaintTime: string,
  now: Date,
): DeadlineView {
  if (!isIsoDate(complaintDate)) {
    return empty('acknowledgement', 'No complaint date recorded.')
  }
  const today = istDate(now)
  if (complaintTime && isIsoTime(complaintTime)) {
    const start = istWallToUtc(complaintDate, complaintTime)
    const due = new Date(start.getTime() + 48 * 60 * 60 * 1000)
    const dueDate = istDate(due)
    let state: DeadlineState = 'upcoming'
    if (now.getTime() > due.getTime()) state = 'late'
    else if (today === dueDate) state = 'due_today'
    return {
      kind: 'acknowledgement',
      dueDate,
      dueAtIso: due.toISOString(),
      state,
      dateOnlyFallback: false,
      note: 'Forty-eight hours from the recorded complaint time, India time.',
    }
  }
  const lastSafeDay = addCalendarDays(complaintDate, 2)
  const state: DeadlineState =
    compareIsoDate(today, lastSafeDay) > 0 ? 'late' : today === lastSafeDay ? 'due_today' : 'upcoming'
  return {
    kind: 'acknowledgement',
    dueDate: lastSafeDay,
    dueAtIso: null,
    state,
    dateOnlyFallback: true,
    note: 'Complaint time was not recorded. Marked late only after the second India calendar day following the complaint date.',
  }
}

/**
 * "One month from the date of receipt" is a calendar month
 * (General Clauses Act, 1897, section 3(35)).
 * 31 January + 1 month = 28 February, or 29 February in a leap year.
 * Late starting the next India calendar day.
 */
export function resolutionDeadline(complaintDate: string, today: string): DeadlineView {
  if (!isIsoDate(complaintDate)) {
    return empty('resolution', 'No complaint date recorded.')
  }
  const dueDate = addCalendarMonths(complaintDate, 1)
  const cmp = compareIsoDate(today, dueDate)
  const state: DeadlineState = cmp < 0 ? 'upcoming' : cmp === 0 ? 'due_today' : 'late'
  return {
    kind: 'resolution',
    dueDate,
    dueAtIso: null,
    state,
    dateOnlyFallback: false,
    note: 'One calendar month from the complaint date. Month-end dates clamp to the last day of the next month.',
  }
}

export function caseIsLate(args: {
  promisedDate: string
  complaintDate: string
  complaintTime: string
  stillOwed: boolean
  acknowledged: boolean
  now: Date
}): boolean {
  if (!args.stillOwed) return false
  const today = istDate(args.now)
  if (args.promisedDate && promisedDeadline(args.promisedDate, today).state === 'late') return true
  if (args.complaintDate) {
    if (!args.acknowledged && acknowledgementDeadline(args.complaintDate, args.complaintTime, args.now).state === 'late') {
      return true
    }
    if (resolutionDeadline(args.complaintDate, today).state === 'late') return true
  }
  return false
}

function empty(kind: DeadlineView['kind'], note: string): DeadlineView {
  return { kind, dueDate: null, dueAtIso: null, state: 'none', dateOnlyFallback: false, note }
}
