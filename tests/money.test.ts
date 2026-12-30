import { describe, expect, it } from 'vitest'
import { isFullyRecovered, isPartial, owedPaise, recoveredPaise, rupeesToPaise } from '../src/domain/money'
import { ledgerTotals } from '../src/domain/totals'
import type { RefundCase } from '../src/domain/types'

function base(partial: Partial<RefundCase>): RefundCase {
  return {
    id: 'c1',
    company: 'Sample',
    orderId: '1',
    item: 'Item',
    promisedPaise: 10000,
    problem: 'refund_missing',
    problemNote: '',
    orderDate: '',
    promisedDate: '',
    complaintDate: '',
    complaintTime: '',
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
    ...partial,
  }
}

describe('partial refunds and totals', () => {
  it('parses rupee amounts into paise', () => {
    expect(rupeesToPaise('1,499.50')).toBe(149950)
    expect(rupeesToPaise('₹899')).toBe(89900)
    expect(rupeesToPaise('12.345')).toBeNull()
  })

  it('tracks a short refund without going negative', () => {
    const receipts = [{ amountPaise: 4000 }]
    expect(recoveredPaise(receipts)).toBe(4000)
    expect(owedPaise(10000, receipts)).toBe(6000)
    expect(isPartial(10000, receipts)).toBe(true)
    expect(isFullyRecovered(10000, receipts)).toBe(false)
    expect(owedPaise(10000, [{ amountPaise: 12000 }])).toBe(0)
  })

  it('sums owed and recovered across cases, ignoring closed remainder', () => {
    const totals = ledgerTotals([
      base({ id: 'a', promisedPaise: 10000, receipts: [{ id: 'r', amountPaise: 2500, date: '2026-12-01', note: '' }], status: 'partial' }),
      base({ id: 'b', promisedPaise: 5000, receipts: [{ id: 'r2', amountPaise: 5000, date: '2026-12-02', note: '' }], status: 'recovered' }),
      base({ id: 'c', promisedPaise: 8000, receipts: [], status: 'closed' }),
    ])
    expect(totals.recoveredPaise).toBe(7500)
    expect(totals.owedPaise).toBe(7500)
    expect(totals.openCases).toBe(1)
    expect(totals.partialCases).toBe(1)
  })
})
