import { isFullyRecovered, isPartial, owedPaise, recoveredPaise } from './money'
import type { CaseStatus, RefundCase } from './types'

export interface LedgerTotals {
  owedPaise: number
  recoveredPaise: number
  openCases: number
  partialCases: number
}

export function caseRecovered(c: RefundCase): number {
  return recoveredPaise(c.receipts)
}

export function caseOwed(c: RefundCase): number {
  if (c.status === 'closed') return 0
  return owedPaise(c.promisedPaise, c.receipts)
}

export function deriveStatus(c: Pick<RefundCase, 'promisedPaise' | 'receipts' | 'status'>): CaseStatus {
  if (c.status === 'closed' && !isFullyRecovered(c.promisedPaise, c.receipts)) return 'closed'
  if (isFullyRecovered(c.promisedPaise, c.receipts)) return 'recovered'
  if (isPartial(c.promisedPaise, c.receipts)) return 'partial'
  return 'waiting'
}

export function ledgerTotals(cases: RefundCase[]): LedgerTotals {
  let owed = 0
  let recovered = 0
  let openCases = 0
  let partialCases = 0
  for (const c of cases) {
    recovered += caseRecovered(c)
    const still = caseOwed(c)
    owed += still
    if (still > 0) openCases += 1
    if (c.status !== 'closed' && isPartial(c.promisedPaise, c.receipts)) partialCases += 1
  }
  return { owedPaise: owed, recoveredPaise: recovered, openCases, partialCases }
}
