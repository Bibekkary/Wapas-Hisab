import { describe, expect, it } from 'vitest'
import { acknowledgementDeadline, promisedDeadline, resolutionDeadline } from '../src/domain/deadlines'
import { istDate } from '../src/domain/dates'
import { formatInr, owedPaise, recoveredPaise } from '../src/domain/money'
import { ledgerTotals } from '../src/domain/totals'
import type { RefundCase } from '../src/domain/types'

function mini(id: string, promised: number, receipts: number[], status: RefundCase['status'] = 'waiting'): RefundCase {
  return {
    id,
    company: id,
    orderId: id,
    item: 'item',
    promisedPaise: promised,
    problem: 'refund_short',
    problemNote: '',
    orderDate: '',
    promisedDate: '',
    complaintDate: '',
    complaintTime: '',
    ticketNumber: '',
    receipts: receipts.map((amountPaise, i) => ({ id: `r${i}`, amountPaise, date: '2026-12-01', note: '' })),
    evidence: [],
    log: [],
    timeline: [],
    escalation: 'support',
    status,
    sample: false,
    createdAt: '',
    updatedAt: '',
  }
}

describe('worked examples', () => {
  it('matches hand calculations', () => {
    const rows: Array<[string, string, string, string]> = []
    const add = (name: string, input: string, expected: string, actual: string) => {
      rows.push([name, input, expected, actual])
      expect(actual, name).toBe(expected)
    }
    add('partial still owed', 'promised ₹799, received ₹300', '49900', String(owedPaise(79900, [{ amountPaise: 30000 }])))
    add('partial recovered', 'promised ₹799, received ₹300', '30000', String(recoveredPaise([{ amountPaise: 30000 }])))
    add('partial format', '49900 paise', '₹499', formatInr(49900, 'en'))
    add('full owed', '₹300 + ₹499 against ₹799', '0', String(owedPaise(79900, [{ amountPaise: 30000 }, { amountPaise: 49900 }])))
    add('full recovered', '₹300 + ₹499', '79900', String(recoveredPaise([{ amountPaise: 30000 }, { amountPaise: 49900 }])))
    const totals = ledgerTotals([
      mini('a', 149900, []),
      mini('b', 89900, [40000], 'partial'),
      mini('c', 5000, [5000], 'recovered'),
      mini('d', 8000, [], 'closed'),
    ])
    add('ledger owed', '149900 + 49900, closed remainder excluded', '199800', String(totals.owedPaise))
    add('ledger recovered', '0+40000+5000', '45000', String(totals.recoveredPaise))
    add('open cases', 'two still owed', '2', String(totals.openCases))
    add('31 Jan 2027 due', 'today 2027-02-28', 'due_today', resolutionDeadline('2027-01-31', '2027-02-28').state)
    add('31 Jan 2027 late', 'today 2027-03-01', 'late', resolutionDeadline('2027-01-31', '2027-03-01').state)
    add('31 Jan 2028 leap', 'today 2028-02-29', 'due_today', resolutionDeadline('2028-01-31', '2028-02-29').state)
    add('31 Mar', 'due date', '2026-04-30', resolutionDeadline('2026-03-31', '2026-04-30').dueDate ?? '')
    add('IST date', '2026-12-29T20:00:00Z', '2026-12-30', istDate(new Date('2026-12-29T20:00:00.000Z')))
    add('promised next day', '2026-12-29 vs 2026-12-30', 'late', promisedDeadline('2026-12-29', '2026-12-30').state)
    const due = new Date('2026-12-12T09:30:00.000Z')
    add('48h exact', '2026-12-10 15:00 IST + 48h', 'due_today', acknowledgementDeadline('2026-12-10', '15:00', due).state)
    add('48h plus 1s', 'one second after', 'late', acknowledgementDeadline('2026-12-10', '15:00', new Date(due.getTime() + 1000)).state)
    add('date-only safe', '2026-12-12 23:30 IST', 'due_today', acknowledgementDeadline('2026-12-10', '', new Date('2026-12-12T18:00:00.000Z')).state)
    add('date-only late', '2026-12-13 00:30 IST', 'late', acknowledgementDeadline('2026-12-10', '', new Date('2026-12-12T19:00:00.000Z')).state)
    console.log(['name', 'input', 'expected', 'actual'].join('\t'))
    for (const row of rows) console.log(row.join('\t'))
  })
})