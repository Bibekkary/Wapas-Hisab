import { describe, expect, it } from 'vitest'
import { buildBackup, parseBackup, restoreBackup } from '../src/domain/backup'
import type { AppSettings, RefundCase } from '../src/domain/types'

const settings: AppSettings = {
  lang: 'hi',
  theme: 'dark',
  onboarded: true,
  remindersEnabled: false,
}

function sampleCase(): RefundCase {
  const blob = new Blob(['proof-bytes'], { type: 'text/plain' })
  return {
    id: 'case-1',
    company: 'Sample Bazaar',
    orderId: 'SAMPLE-1',
    item: 'Kurta',
    promisedPaise: 149900,
    problem: 'refund_short',
    problemNote: 'Short refund',
    orderDate: '2026-11-02',
    promisedDate: '2026-12-10',
    complaintDate: '2026-12-12',
    complaintTime: '11:30',
    ticketNumber: 'T-1',
    receipts: [{ id: 'rc1', amountPaise: 40000, date: '2026-12-15', note: 'Partial' }],
    evidence: [
      {
        id: 'ev1',
        kind: 'screenshot',
        name: 'proof.txt',
        mime: 'text/plain',
        createdAt: '2026-12-15T00:00:00.000Z',
        blob,
      },
    ],
    log: [],
    timeline: [],
    escalation: 'grievance',
    status: 'partial',
    sample: false,
    createdAt: '2026-12-12T00:00:00.000Z',
    updatedAt: '2026-12-15T00:00:00.000Z',
  }
}

describe('backup and restore', () => {
  it('round-trips cases, settings, partial refunds and evidence bytes', async () => {
    const backup = await buildBackup([sampleCase()], settings, new Date('2026-12-29T00:00:00.000Z'))
    const raw = JSON.stringify(backup)
    const restored = await restoreBackup(raw)
    expect(restored.settings.lang).toBe('hi')
    expect(restored.cases).toHaveLength(1)
    expect(restored.cases[0].receipts[0].amountPaise).toBe(40000)
    expect(restored.cases[0].promisedPaise).toBe(149900)
    const text = await restored.cases[0].evidence[0].blob.text()
    expect(text).toBe('proof-bytes')
  })

  it('rejects a file that is not a Wapas Hisab backup', () => {
    expect(() => parseBackup('{"hello":true}')).toThrow(/not a Wapas Hisab backup/)
    expect(() => parseBackup('not-json')).toThrow(/not valid JSON/)
  })
})
