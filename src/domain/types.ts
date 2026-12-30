export type Lang = 'en' | 'hi'
export type Theme = 'light' | 'dark'

export type ProblemKind =
  | 'refund_missing'
  | 'refund_short'
  | 'return_stuck'
  | 'cancelled_no_refund'
  | 'other'

export type EscalationStep = 'support' | 'grievance' | 'nch' | 'ejagriti'

export type CaseStatus =
  | 'waiting'
  | 'partial'
  | 'recovered'
  | 'closed'

export interface RefundReceipt {
  id: string
  amountPaise: number
  date: string
  note: string
}

export interface EvidenceItem {
  id: string
  kind: 'screenshot' | 'receipt' | 'other'
  name: string
  mime: string
  createdAt: string
  blob: Blob
}

export interface LogEntry {
  id: string
  at: string
  channel: 'call' | 'chat' | 'email' | 'note'
  summary: string
  reference: string
}

export interface TimelineEvent {
  id: string
  at: string
  kind: string
  detail: string
  /** Links a payment entry to its receipt. Entries saved by older versions lack it. */
  receiptId?: string
}

export interface RefundCase {
  id: string
  company: string
  orderId: string
  item: string
  promisedPaise: number
  problem: ProblemKind
  problemNote: string
  orderDate: string
  promisedDate: string
  complaintDate: string
  complaintTime: string
  ticketNumber: string
  receipts: RefundReceipt[]
  evidence: EvidenceItem[]
  log: LogEntry[]
  timeline: TimelineEvent[]
  escalation: EscalationStep
  status: CaseStatus
  sample: boolean
  createdAt: string
  updatedAt: string
}

export interface AppSettings {
  lang: Lang
  theme: Theme
  onboarded: boolean
  remindersEnabled: boolean
}

export interface BackupFile {
  format: 'wapas-hisab-backup'
  version: 1
  exportedAt: string
  settings: AppSettings
  cases: SerializedCase[]
}

export interface SerializedEvidence {
  id: string
  kind: EvidenceItem['kind']
  name: string
  mime: string
  createdAt: string
  dataBase64: string
}

export interface SerializedCase extends Omit<RefundCase, 'evidence'> {
  evidence: SerializedEvidence[]
}
