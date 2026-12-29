import type { AppSettings, BackupFile, RefundCase, SerializedCase } from './types'

export const BACKUP_FORMAT = 'wapas-hisab-backup' as const
export const BACKUP_VERSION = 1 as const

export async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

export function base64ToBlob(dataBase64: string, mime: string): Blob {
  const binary = atob(dataBase64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: mime || 'application/octet-stream' })
}

export async function serializeCases(cases: RefundCase[]): Promise<SerializedCase[]> {
  const out: SerializedCase[] = []
  for (const c of cases) {
    const evidence = []
    for (const item of c.evidence) {
      evidence.push({
        id: item.id,
        kind: item.kind,
        name: item.name,
        mime: item.mime,
        createdAt: item.createdAt,
        dataBase64: await blobToBase64(item.blob),
      })
    }
    const { evidence: _drop, ...rest } = c
    out.push({ ...rest, evidence })
  }
  return out
}

export function deserializeCases(cases: SerializedCase[]): RefundCase[] {
  return cases.map((c) => ({
    ...c,
    evidence: c.evidence.map((item) => ({
      id: item.id,
      kind: item.kind,
      name: item.name,
      mime: item.mime,
      createdAt: item.createdAt,
      blob: base64ToBlob(item.dataBase64, item.mime),
    })),
  }))
}

export async function buildBackup(cases: RefundCase[], settings: AppSettings, now: Date = new Date()): Promise<BackupFile> {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    settings,
    cases: await serializeCases(cases),
  }
}

export function parseBackup(raw: string): BackupFile {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    throw new Error('Backup file is not valid JSON.')
  }
  if (!data || typeof data !== 'object') throw new Error('Backup file is empty.')
  const file = data as Partial<BackupFile>
  if (file.format !== BACKUP_FORMAT) throw new Error('This file is not a Wapas Hisab backup.')
  if (file.version !== BACKUP_VERSION) throw new Error('This backup version is not supported.')
  if (!Array.isArray(file.cases)) throw new Error('Backup is missing cases.')
  if (!file.settings || typeof file.settings !== 'object') throw new Error('Backup is missing settings.')
  for (const c of file.cases) {
    if (!c || typeof c.id !== 'string' || typeof c.company !== 'string') {
      throw new Error('Backup contains a case that cannot be read.')
    }
    if (!Array.isArray(c.receipts) || !Array.isArray(c.evidence)) {
      throw new Error('Backup contains a case with missing records.')
    }
  }
  return file as BackupFile
}

export async function restoreBackup(raw: string): Promise<{ cases: RefundCase[]; settings: AppSettings }> {
  const file = parseBackup(raw)
  return {
    cases: deserializeCases(file.cases).map((c) => ({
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
    })),
    settings: file.settings,
  }
}
