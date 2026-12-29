import { addCalendarDays } from './dates'
import type { RefundCase } from './types'

function fold(line: string): string {
  return line.replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
}

function stamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

const VTIMEZONE = [
  'BEGIN:VTIMEZONE',
  'TZID:Asia/Kolkata',
  'BEGIN:STANDARD',
  'DTSTART:19700101T000000',
  'TZOFFSETFROM:+0530',
  'TZOFFSETTO:+0530',
  'TZNAME:IST',
  'END:STANDARD',
  'END:VTIMEZONE',
]

export function caseCalendar(c: RefundCase, now: Date = new Date()): string {
  const events: string[] = []
  const uidBase = c.id.replace(/[^a-zA-Z0-9]/g, '')
  if (c.promisedDate) {
    events.push(event(`${uidBase}-promised`, c.promisedDate, `Refund promised: ${c.company}`, `Check whether the refund arrived. Order ${c.orderId || 'not recorded'}.`, now))
  }
  if (c.complaintDate) {
    const ackDay = addCalendarDays(c.complaintDate, 2)
    events.push(event(`${uidBase}-ack`, ackDay, `Check acknowledgement: ${c.company}`, 'E-commerce rules: the grievance officer should acknowledge within 48 hours of receipt.', now))
  }
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Wapas Hisab//Refund reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...VTIMEZONE,
    ...events,
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}

function event(uid: string, isoDate: string, summary: string, description: string, now: Date): string {
  const day = isoDate.replace(/-/g, '')
  return [
    'BEGIN:VEVENT',
    `UID:${uid}@wapas-hisab.local`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART;TZID=Asia/Kolkata:${day}T090000`,
    `DTEND;TZID=Asia/Kolkata:${day}T093000`,
    `SUMMARY:${fold(summary)}`,
    `DESCRIPTION:${fold(description)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${fold(summary)}`,
    'TRIGGER:-PT0M',
    'END:VALARM',
    'END:VEVENT',
  ].join('\r\n')
}

export function validateCalendar(ics: string): string[] {
  const errors: string[] = []
  if (!ics.startsWith('BEGIN:VCALENDAR\r\n')) errors.push('Calendar must start with BEGIN:VCALENDAR and CRLF.')
  if (!ics.includes('\r\nEND:VCALENDAR')) errors.push('Calendar must end with END:VCALENDAR.')
  if (ics.replace(/\r\n/g, '').includes('\n')) errors.push('Calendar lines must use CRLF.')
  if (!ics.includes('TZID:Asia/Kolkata')) errors.push('Calendar must name Asia/Kolkata.')
  const events = ics.split('BEGIN:VEVENT').length - 1
  const alarms = ics.split('BEGIN:VALARM').length - 1
  if (events > 0 && alarms !== events) errors.push('Each event needs a reminder.')
  if (/DTSTART;TZID=Asia\/Kolkata:\d{8}T090000/.test(ics) === false && events > 0) {
    errors.push('Events must start at 09:00 India time.')
  }
  return errors
}
