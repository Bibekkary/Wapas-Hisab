import { describe, expect, it } from 'vitest'
import { draftContainsInventedThreat, generateDraft } from '../src/domain/drafts'
import type { EscalationStep, Lang, RefundCase } from '../src/domain/types'

const sample: RefundCase = {
  id: 'c1',
  company: 'Sample Bazaar',
  orderId: 'SAMPLE-1042',
  item: 'Cotton kurta',
  promisedPaise: 149900,
  problem: 'refund_missing',
  problemNote: 'Return picked up. Refund not credited.',
  orderDate: '2026-11-02',
  promisedDate: '2026-12-10',
  complaintDate: '2026-12-12',
  complaintTime: '11:30',
  ticketNumber: 'SAMPLE-TKT-88',
  receipts: [{ id: 'r1', amountPaise: 0, date: '2026-12-01', note: '' }].filter((r) => r.amountPaise > 0),
  evidence: [],
  log: [],
  timeline: [],
  escalation: 'support',
  status: 'waiting',
  sample: true,
  createdAt: '',
  updatedAt: '',
}

const STEPS: EscalationStep[] = ['support', 'grievance', 'nch', 'ejagriti']
const LANGS: Lang[] = ['en', 'hi']

describe('draft generation', () => {
  it('writes English drafts from recorded facts only', () => {
    const draft = generateDraft(sample, 'grievance', 'en')
    expect(draft.subject).toContain('SAMPLE-1042')
    expect(draft.body).toContain('Sample Bazaar')
    expect(draft.body).toContain('SAMPLE-TKT-88')
    expect(draft.body).toContain('copy of the complaint as recorded')
    expect(draft.body).not.toMatch(/Amazon|Flipkart|will sue/i)
    expect(draftContainsInventedThreat(draft.body)).toBe(false)
  })

  it('writes Hindi drafts with the same facts', () => {
    const draft = generateDraft(sample, 'nch', 'hi')
    expect(draft.lang).toBe('hi')
    expect(draft.body).toContain('Sample Bazaar')
    expect(draft.body).toContain('SAMPLE-1042')
    expect(draft.body).toContain('1915')
    expect(draft.body).toContain('खुद')
    expect(draftContainsInventedThreat(draft.body)).toBe(false)
  })

  it('does not invent missing facts', () => {
    const draft = generateDraft({ ...sample, ticketNumber: '', promisedDate: '' }, 'support', 'en')
    expect(draft.body).not.toContain('Promised refund date:')
    expect(draft.body).not.toContain('not recorded')
    expect(draft.body).not.toContain('SAMPLE-TKT-88')
    expect(draft.body).not.toMatch(/\[ticket number/)
  })

  it('keeps Hindi drafts free of formal slash forms and the old formal words', () => {
    const draft = generateDraft(sample, 'ejagriti', 'hi')
    expect(draft.body).not.toMatch(/अनुवर्ती|परिसीमा|रहा\/रही|करूँगा\/करूँगी/)
    expect(draft.body).toContain('दो साल')
  })

  it('covers every escalation step in both languages', () => {
    for (const step of STEPS) {
      for (const lang of LANGS) {
        const draft = generateDraft(sample, step, lang)
        expect(draft.body.length).toBeGreaterThan(80)
        expect(draft.body).toContain('SAMPLE-1042')
      }
    }
  })

  it('reads naturally when order ID, item, or both are missing', () => {
    const variants = [
      { name: 'all facts', orderId: 'SAMPLE-1042', item: 'Cotton kurta' },
      { name: 'no order ID', orderId: '', item: 'Cotton kurta' },
      { name: 'no item', orderId: 'SAMPLE-1042', item: '' },
      { name: 'neither', orderId: '', item: '' },
    ]
    for (const variant of variants) {
      for (const step of STEPS) {
        for (const lang of LANGS) {
          const draft = generateDraft({ ...sample, orderId: variant.orderId, item: variant.item }, step, lang)
          const text = `${draft.subject}\n${draft.body}`
          expect(text, `${variant.name} ${step} ${lang}`).not.toMatch(/not recorded|दर्ज नहीं/)
          expect(draft.subject, `${variant.name} ${step} ${lang}`).not.toMatch(/ऑर्डर\s+के|order\s*$|order\s+for|for order\s*$/)
          if (variant.orderId) {
            expect(draft.subject).toContain('SAMPLE-1042')
            expect(draft.body).toContain('SAMPLE-1042')
          } else {
            expect(draft.subject).not.toContain('SAMPLE-1042')
            expect(draft.body).not.toMatch(/Order ID:|ऑर्डर संख्या:/)
            expect(draft.subject.trim().length).toBeGreaterThan(8)
          }
          if (variant.item) {
            expect(draft.body).toContain('Cotton kurta')
          } else {
            expect(draft.body).not.toMatch(/^Item:|^सामान:/m)
            expect(draft.body).not.toContain('Cotton kurta')
          }
        }
      }
    }
  })
})
