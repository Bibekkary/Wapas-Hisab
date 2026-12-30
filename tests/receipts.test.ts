import { describe, expect, it } from 'vitest'
import { buildBackup, restoreBackup } from '../src/domain/backup'
import { caseShareText } from '../src/domain/exportCase'
import { extraPaise, paiseToInput, rupeesToPaise } from '../src/domain/money'
import { suggestNextAction } from '../src/domain/nextAction'
import { addReceipt, editReceipt, overpaymentFor, removeReceipt } from '../src/domain/receipts'
import { sampleCases } from '../src/domain/sample'
import { caseOwed, ledgerTotals } from '../src/domain/totals'
import type { RefundCase } from '../src/domain/types'

// Sample Bazaar: ₹1,499 promised, nothing received.
const fresh = (): RefundCase => sampleCases(new Date('2026-12-29T06:00:00Z'))[0]
const idOf = (c: RefundCase, i = 0) => c.receipts[i].id

describe('recording payments', () => {
  it('adds a payment with a linked timeline entry', () => {
    const c = addReceipt(fresh(), 50000, '2026-12-20', 'en')
    expect(c.status).toBe('partial')
    expect(c.timeline.at(-1)).toMatchObject({ at: '2026-12-20', kind: 'partial', detail: 'Money received: ₹500', receiptId: idOf(c) })
  })

  it('fills the edit field with text that reads back exactly', () => {
    for (const paise of [1, 1250, 149900, 12345605]) expect(rupeesToPaise(paiseToInput(paise))).toBe(paise)
  })
})

describe('editing a payment', () => {
  it('updates the amount, date, status and timeline entry', () => {
    const before = addReceipt(fresh(), 50000, '2026-12-20', 'en')
    const after = editReceipt(before, idOf(before), 149900, '2026-12-22', 'en')
    expect(after.receipts).toHaveLength(1)
    expect(after.status).toBe('recovered')
    expect(caseOwed(after)).toBe(0)
    expect(after.timeline).toHaveLength(before.timeline.length)
    expect(after.timeline.at(-1)).toMatchObject({ at: '2026-12-22', kind: 'recovered', detail: 'Money received: ₹1,499' })
  })

  it('keeps the language the entry was written in', () => {
    const before = addReceipt(fresh(), 50000, '2026-12-20', 'hi')
    const after = editReceipt(before, idOf(before), 60000, '2026-12-20', 'en')
    expect(after.timeline.at(-1)?.detail).toBe('राशि मिली: ₹600')
  })

  it('reopens a recovered case when the amount is lowered', () => {
    const before = addReceipt(fresh(), 149900, '2026-12-20', 'en')
    const after = editReceipt(before, idOf(before), 49900, '2026-12-20', 'en')
    expect(after.status).toBe('partial')
    expect(ledgerTotals([after]).owedPaise).toBe(100000)
    expect(suggestNextAction(after, new Date('2026-12-29T06:00:00Z')).step).not.toBe('done')
    expect(caseShareText(after, 'en')).toContain('Money received: ₹499')
  })
})

describe('removing a payment', () => {
  it('removes only the chosen payment and its entry', () => {
    const start = fresh()
    const two = addReceipt(addReceipt(start, 50000, '2026-12-20', 'en'), 99900, '2026-12-21', 'en')
    expect(two.status).toBe('recovered')
    const one = removeReceipt(two, idOf(two, 1))
    expect(one.receipts).toEqual([two.receipts[0]])
    expect(one.status).toBe('partial')
    const none = removeReceipt(one, idOf(one))
    expect(none.status).toBe('waiting')
    expect(none.timeline).toEqual(start.timeline)
  })

  it('leaves a closed case closed', () => {
    const c = { ...addReceipt(fresh(), 50000, '2026-12-20', 'en'), status: 'closed' as const }
    expect(removeReceipt(c, idOf(c)).status).toBe('closed')
  })

  it('ignores an unknown payment', () => {
    const c = fresh()
    expect(removeReceipt(c, 'nope')).toBe(c)
    expect(editReceipt(c, 'nope', 100, '2026-12-20', 'en')).toBe(c)
  })
})

describe('payments saved before this change', () => {
  const legacy = (detail: string): RefundCase => ({
    ...fresh(),
    receipts: [{ id: 'old', amountPaise: 120050, date: '2026-12-20', note: '' }],
    timeline: [
      { id: 't1', at: '2026-12-20', kind: 'partial', detail: 'Bank credit' },
      { id: 't2', at: '2026-12-20', kind: 'partial', detail },
    ],
    status: 'partial',
  })

  it('matches older entries by date and amount', () => {
    expect(removeReceipt(legacy('Money received: ₹1,200.50'), 'old').timeline.map((e) => e.id)).toEqual(['t1'])
    expect(removeReceipt(legacy('राशि मिली: ₹1,200.50'), 'old').timeline.map((e) => e.id)).toEqual(['t1'])
    expect(editReceipt(legacy('Money received: ₹1,200.50'), 'old', 10000, '2026-12-21', 'en').timeline[1]).toMatchObject({
      at: '2026-12-21',
      detail: 'Money received: ₹100',
      receiptId: 'old',
    })
  })

  it('never touches unrecognised entries', () => {
    expect(removeReceipt(legacy('Something else'), 'old').timeline).toHaveLength(2)
  })

  it('handles the sample payment', () => {
    const c = sampleCases()[1]
    expect(removeReceipt(c, idOf(c)).timeline).toEqual([])
  })

  it('keeps the link through backup and restore', async () => {
    const c = addReceipt(fresh(), 50000, '2026-12-20', 'en')
    const backup = await buildBackup([c], { lang: 'en', theme: 'light', onboarded: true, remindersEnabled: false })
    const restored = await restoreBackup(JSON.stringify(backup))
    expect(restored.cases[0].timeline.at(-1)?.receiptId).toBe(idOf(c))
  })
})

describe('more than is owed', () => {
  it('reports only the amount beyond what is owed', () => {
    const c = addReceipt(fresh(), 100000, '2026-12-20', 'en')
    expect(overpaymentFor(c, 49900)).toBe(0)
    expect(overpaymentFor(c, 50000)).toBe(100)
    const over = addReceipt(c, 59900, '2026-12-21', 'en')
    expect(extraPaise(over.promisedPaise, over.receipts)).toBe(10000)
    expect(caseOwed(over)).toBe(0)
  })

  it('does not count the edited payment twice', () => {
    const c = addReceipt(fresh(), 100000, '2026-12-20', 'en')
    expect(overpaymentFor(c, 149900, idOf(c))).toBe(0)
    expect(overpaymentFor(c, 150000, idOf(c))).toBe(100)
  })

  it('warns on an edit only when the amount goes up', () => {
    const c = addReceipt(fresh(), 160000, '2026-12-20', 'en')
    expect(overpaymentFor(c, 160000, idOf(c))).toBe(0)
    expect(overpaymentFor(c, 155000, idOf(c))).toBe(0)
    expect(overpaymentFor(c, 170000, idOf(c))).toBe(20100)
  })
})
