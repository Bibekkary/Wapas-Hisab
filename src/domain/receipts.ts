import { uid } from './dates'
import { extraPaise, formatInr, owedPaise, rupeesToPaise } from './money'
import { deriveStatus } from './totals'
import type { Lang, RefundCase, RefundReceipt, TimelineEvent } from './types'

const PREFIX: Record<Lang, string> = { en: 'Money received: ', hi: 'राशि मिली: ' }
const SAMPLE_DETAIL = 'Partial refund recorded (sample).'

function isPaymentEvent(event: TimelineEvent): boolean {
  return event.kind === 'partial' || event.kind === 'recovered'
}

function eventLang(event: TimelineEvent): Lang | null {
  if (event.detail.startsWith(PREFIX.en)) return 'en'
  if (event.detail.startsWith(PREFIX.hi)) return 'hi'
  return null
}

function detailFor(amountPaise: number, lang: Lang): string {
  return `${PREFIX[lang]}${formatInr(amountPaise, lang)}`
}

function legacyMatch(event: TimelineEvent, receipt: RefundReceipt): boolean {
  if (event.receiptId || !isPaymentEvent(event) || event.at !== receipt.date) return false
  if (event.detail === SAMPLE_DETAIL) return true
  const lang = eventLang(event)
  return lang !== null && rupeesToPaise(event.detail.slice(PREFIX[lang].length)) === receipt.amountPaise
}

/** Find the timeline entry the app wrote for this receipt, or -1. */
function findEvent(c: RefundCase, receipt: RefundReceipt): number {
  const linked = c.timeline.findIndex((event) => event.receiptId === receipt.id)
  if (linked >= 0) return linked
  // Identical older payments are interchangeable, so any matching entry will do.
  return c.timeline.findIndex((event) => legacyMatch(event, receipt))
}

/** Extra money that saving this payment would add beyond the promised amount. */
export function overpaymentFor(c: RefundCase, amountPaise: number, editingId?: string): number {
  const others = c.receipts.filter((r) => r.id !== editingId)
  const extra = extraPaise(c.promisedPaise, [...others, { amountPaise }])
  const before = c.receipts.find((r) => r.id === editingId)
  if (before && amountPaise <= before.amountPaise) return 0
  return extra
}

function withReceipts(c: RefundCase, receipts: RefundReceipt[], timeline: TimelineEvent[]): RefundCase {
  return { ...c, receipts, timeline, status: deriveStatus({ ...c, receipts }) }
}

export function addReceipt(c: RefundCase, amountPaise: number, date: string, lang: Lang): RefundCase {
  const receipt: RefundReceipt = { id: uid('rcpt'), amountPaise, date, note: '' }
  const receipts = [...c.receipts, receipt]
  const event: TimelineEvent = {
    id: uid('tl'),
    at: date,
    kind: owedPaise(c.promisedPaise, receipts) === 0 ? 'recovered' : 'partial',
    detail: detailFor(amountPaise, lang),
    receiptId: receipt.id,
  }
  return withReceipts(c, receipts, [...c.timeline, event])
}

export function editReceipt(c: RefundCase, id: string, amountPaise: number, date: string, lang: Lang): RefundCase {
  const before = c.receipts.find((r) => r.id === id)
  if (!before) return c
  const receipts = c.receipts.map((r) => (r.id === id ? { ...r, amountPaise, date } : r))
  const index = findEvent(c, before)
  const timeline = c.timeline.map((event, i) =>
    i === index
      ? {
          ...event,
          at: date,
          kind: owedPaise(c.promisedPaise, receipts) === 0 ? 'recovered' : 'partial',
          detail: detailFor(amountPaise, eventLang(event) ?? lang),
          receiptId: id,
        }
      : event,
  )
  return withReceipts(c, receipts, timeline)
}

export function removeReceipt(c: RefundCase, id: string): RefundCase {
  const before = c.receipts.find((r) => r.id === id)
  if (!before) return c
  const index = findEvent(c, before)
  return withReceipts(
    c,
    c.receipts.filter((r) => r.id !== id),
    c.timeline.filter((_, i) => i !== index),
  )
}
