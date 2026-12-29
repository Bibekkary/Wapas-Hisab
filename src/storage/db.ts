import type { AppSettings, RefundCase } from '../domain/types'

const DB_NAME = 'wapas-hisab'
const DB_VERSION = 1
const CASES = 'cases'
const META = 'meta'

const DEFAULT_SETTINGS: AppSettings = {
  lang: 'en',
  theme: 'light',
  onboarded: false,
  remindersEnabled: false,
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(CASES)) db.createObjectStore(CASES, { keyPath: 'id' })
      if (!db.objectStoreNames.contains(META)) db.createObjectStore(META)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Could not open local storage.'))
  })
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Local storage write failed.'))
    tx.onabort = () => reject(tx.error ?? new Error('Local storage write was aborted.'))
  })
}

export async function loadCases(): Promise<RefundCase[]> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(CASES, 'readonly')
    const req = tx.objectStore(CASES).getAll()
    req.onsuccess = () => resolve(((req.result as RefundCase[]) ?? []).map(normalizeCase))
    req.onerror = () => reject(req.error ?? new Error('Could not read cases.'))
  })
}

export async function saveCase(refundCase: RefundCase): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(CASES, 'readwrite')
  tx.objectStore(CASES).put(refundCase)
  await txDone(tx)
}

export async function saveAllCases(cases: RefundCase[]): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(CASES, 'readwrite')
  const store = tx.objectStore(CASES)
  store.clear()
  for (const c of cases) store.put(c)
  await txDone(tx)
}

export async function deleteCase(id: string): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(CASES, 'readwrite')
  tx.objectStore(CASES).delete(id)
  await txDone(tx)
}

export async function loadSettings(): Promise<AppSettings> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(META, 'readonly')
    const req = tx.objectStore(META).get('settings')
    req.onsuccess = () => resolve({ ...DEFAULT_SETTINGS, ...(req.result as AppSettings | undefined) })
    req.onerror = () => reject(req.error ?? new Error('Could not read settings.'))
  })
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(META, 'readwrite')
  tx.objectStore(META).put(settings, 'settings')
  await txDone(tx)
}

export async function wipeAll(): Promise<void> {
  const db = await openDb()
  const tx = db.transaction([CASES, META], 'readwrite')
  tx.objectStore(CASES).clear()
  tx.objectStore(META).clear()
  await txDone(tx)
}

function normalizeCase(c: RefundCase): RefundCase {
  return {
    ...c,
    orderId: c.orderId ?? '',
    item: c.item ?? '',
    problemNote: c.problemNote ?? '',
    orderDate: c.orderDate ?? '',
    promisedDate: c.promisedDate ?? '',
    complaintDate: c.complaintDate ?? '',
    complaintTime: c.complaintTime ?? '',
    ticketNumber: c.ticketNumber ?? '',
    receipts: c.receipts ?? [],
    evidence: c.evidence ?? [],
    log: c.log ?? [],
    timeline: c.timeline ?? [],
    escalation: c.escalation ?? 'support',
    status: c.status ?? 'waiting',
    sample: Boolean(c.sample),
  }
}

export { DEFAULT_SETTINGS }
