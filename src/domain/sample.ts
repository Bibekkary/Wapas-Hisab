import { uid } from './dates'
import type { RefundCase } from './types'

export function sampleCases(now: Date = new Date()): RefundCase[] {
  const created = now.toISOString()
  return [
    {
      id: uid('sample'),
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
      receipts: [],
      evidence: [],
      log: [
        {
          id: uid('log'),
          at: '2026-12-12T06:00:00.000Z',
          channel: 'chat',
          summary: 'Support said the refund would follow after quality check.',
          reference: 'SAMPLE-TKT-88',
        },
      ],
      timeline: [
        { id: uid('tl'), at: '2026-11-02', kind: 'ordered', detail: 'Order placed (sample).' },
        { id: uid('tl'), at: '2026-12-10', kind: 'promised', detail: 'Promised refund date passed (sample).' },
        { id: uid('tl'), at: '2026-12-12', kind: 'complaint', detail: 'Complaint raised with support (sample).' },
      ],
      escalation: 'support',
      status: 'waiting',
      sample: true,
      createdAt: created,
      updatedAt: created,
    },
    {
      id: uid('sample'),
      company: 'Sample Kitchen',
      orderId: 'SAMPLE-2201',
      item: 'Mixer jar',
      promisedPaise: 89900,
      problem: 'refund_short',
      problemNote: 'Partial refund received.',
      orderDate: '2026-10-18',
      promisedDate: '2026-11-01',
      complaintDate: '2026-11-03',
      complaintTime: '',
      ticketNumber: 'SAMPLE-TKT-19',
      receipts: [{ id: uid('rcpt'), amountPaise: 40000, date: '2026-11-08', note: 'Partial credit (sample)' }],
      evidence: [],
      log: [],
      timeline: [
        { id: uid('tl'), at: '2026-11-08', kind: 'partial', detail: 'Partial refund recorded (sample).' },
      ],
      escalation: 'grievance',
      status: 'partial',
      sample: true,
      createdAt: created,
      updatedAt: created,
    },
  ]
}
