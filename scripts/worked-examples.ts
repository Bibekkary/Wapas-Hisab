import { acknowledgementDeadline, promisedDeadline, resolutionDeadline } from '../src/domain/deadlines.ts'
import { istDate } from '../src/domain/dates.ts'
import { formatInr, owedPaise, recoveredPaise } from '../src/domain/money.ts'
import { ledgerTotals } from '../src/domain/totals.ts'
import type { RefundCase } from '../src/domain/types.ts'

function row(name: string, input: string, expected: string, actual: string) {
  const pass = expected === actual
  console.log(`${pass ? 'PASS' : 'FAIL'}\t${name}\t${input}\t${expected}\t${actual}`)
  if (!pass) process.exitCode = 1
}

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

console.log('name\tinput\texpected\tactual')

const partialOwed = owedPaise(79900, [{ amountPaise: 30000 }])
row('partial still owed', 'promised ₹799, received ₹300', '49900', String(partialOwed))
row('partial recovered', 'promised ₹799, received ₹300', '30000', String(recoveredPaise([{ amountPaise: 30000 }])))
row('partial format owed', '49900 paise', '₹499', formatInr(partialOwed, 'en'))

const full = owedPaise(79900, [{ amountPaise: 30000 }, { amountPaise: 49900 }])
row('full refund owed', '₹300 + ₹499 against ₹799', '0', String(full))
row('full recovered', '₹300 + ₹499', '79900', String(recoveredPaise([{ amountPaise: 30000 }, { amountPaise: 49900 }])))

const totals = ledgerTotals([
  mini('a', 149900, []),
  mini('b', 89900, [40000], 'partial'),
  mini('c', 5000, [5000], 'recovered'),
  mini('d', 8000, [], 'closed'),
])
row('ledger owed', '1499 + (899-400) + recovered 50 ignored + closed 80 ignored', '199800', String(totals.owedPaise))
row('ledger recovered', '0 + 400 + 50 + 0', '45000', String(totals.recoveredPaise))
row('ledger open cases', 'only positive owed', '2', String(totals.openCases))

row('month end non-leap', 'complaint 2027-01-31, today 2027-02-28', 'due_today', resolutionDeadline('2027-01-31', '2027-02-28').state)
row('month end non-leap late', 'complaint 2027-01-31, today 2027-03-01', 'late', resolutionDeadline('2027-01-31', '2027-03-01').state)
row('month end leap', 'complaint 2028-01-31, today 2028-02-29', 'due_today', resolutionDeadline('2028-01-31', '2028-02-29').state)
row('month end leap late', 'complaint 2028-01-31, today 2028-03-01 IST date', 'late', resolutionDeadline('2028-01-31', '2028-03-01').state)
row('march 31', '2026-03-31 + 1 month', '2026-04-30', resolutionDeadline('2026-03-31', '2026-04-30').dueDate ?? '')

row('ist date after utc midnight', '2026-12-29T20:00:00.000Z', '2026-12-30', istDate(new Date('2026-12-29T20:00:00.000Z')))
row('promised late next IST day', 'promised 2026-12-29, today 2026-12-30', 'late', promisedDeadline('2026-12-29', '2026-12-30').state)

const due = new Date('2026-12-12T09:30:00.000Z')
row('48h IST still inside', 'complaint 2026-12-10 15:00 IST, now 2026-12-12 15:00 IST', 'due_today', acknowledgementDeadline('2026-12-10', '15:00', due).state)
row('48h IST one second late', 'same start, now 15:00:01 IST', 'late', acknowledgementDeadline('2026-12-10', '15:00', new Date(due.getTime() + 1000)).state)
row('date-only not late yet', 'complaint 2026-12-10, now 2026-12-12 23:30 IST', 'due_today', acknowledgementDeadline('2026-12-10', '', new Date('2026-12-12T18:00:00.000Z')).state)
row('date-only late next IST morning', 'complaint 2026-12-10, now 2026-12-13 00:30 IST', 'late', acknowledgementDeadline('2026-12-10', '', new Date('2026-12-12T19:00:00.000Z')).state)
