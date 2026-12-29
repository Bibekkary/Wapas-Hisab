import { describe, expect, it } from 'vitest'
import { caseCalendar, validateCalendar } from '../src/domain/ics'
import type { RefundCase } from '../src/domain/types'

const sample: RefundCase = {
  id: 'case_1',
  company: 'Nadi Mart',
  orderId: 'ND-1',
  item: 'Bottle',
  promisedPaise: 89900,
  problem: 'refund_missing',
  problemNote: '',
  orderDate: '',
  promisedDate: '2026-12-20',
  complaintDate: '2026-12-12',
  complaintTime: '11:30',
  ticketNumber: '',
  receipts: [],
  evidence: [],
  log: [],
  timeline: [],
  escalation: 'support',
  status: 'waiting',
  sample: false,
  createdAt: '',
  updatedAt: '',
}

describe('calendar export', () => {
  it('writes India-time events with reminders and passes validation', () => {
    const ics = caseCalendar(sample, new Date('2026-12-29T00:00:00.000Z'))
    expect(validateCalendar(ics)).toEqual([])
    expect(ics).toContain('DTSTART;TZID=Asia/Kolkata:20261220T090000')
    expect(ics).toContain('DTSTART;TZID=Asia/Kolkata:20261214T090000')
    expect(ics).toContain('BEGIN:VALARM')
    expect(ics).toContain('TZID:Asia/Kolkata')
  })
})
