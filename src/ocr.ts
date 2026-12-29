export interface OcrGuess {
  company: string
  item: string
  orderId: string
  amount: string
  promisedDate: string
  orderDate: string
  ticketNumber: string
  rawText: string
}

export type OcrField = 'company' | 'item' | 'orderId' | 'amount' | 'promisedDate' | 'orderDate' | 'ticketNumber'

let workerPromise: Promise<import('tesseract.js').Worker> | null = null
let progressSink: ((n: number) => void) | undefined

async function getWorker() {
  if (!workerPromise) {
    workerPromise = import('tesseract.js').then(({ createWorker }) =>
      createWorker('eng+hin', 1, {
        logger: (m) => {
          if (typeof m.progress === 'number' && (m.status === 'recognizing text' || m.status === 'loading language traineddata')) {
            progressSink?.(m.progress)
          }
        },
      }),
    ).catch((err) => {
      workerPromise = null
      throw err
    })
  }
  return workerPromise
}

/** On-device only. The image never leaves the phone. */
export async function readScreenshot(file: Blob, onProgress?: (n: number) => void): Promise<OcrGuess> {
  progressSink = onProgress
  try {
    const worker = await getWorker()
    const result = await worker.recognize(file)
    const rawText = result.data.text || ''
    return { ...guessFields(rawText), rawText }
  } finally {
    progressSink = undefined
  }
}

const MONTHS: Record<string, string> = {
  jan: '01', january: '01', जन: '01', जनवरी: '01',
  feb: '02', february: '02', फर: '02', फरवरी: '02',
  mar: '03', march: '03', मार्च: '03',
  apr: '04', april: '04', अप्रैल: '04',
  may: '05', मई: '05',
  jun: '06', june: '06', जून: '06',
  jul: '07', july: '07', जुल: '07', जुलाई: '07',
  aug: '08', august: '08', अग: '08', अगस्त: '08',
  sep: '09', sept: '09', september: '09', सित: '09', सितंबर: '09', सितम्बर: '09',
  oct: '10', october: '10', अक्टू: '10', अक्टूबर: '10',
  nov: '11', november: '11', नव: '11', नवंबर: '11', नवम्बर: '11',
  dec: '12', december: '12', दिस: '12', दिसंबर: '12', दिसम्बर: '12',
}

const GENERIC_HEAD = /^(order|orders|details|invoice|receipt|refund|status|payment|summary|ऑर्डर|रसीद|रिफंड|विवरण)$/i

export function guessFields(text: string): Omit<OcrGuess, 'rawText'> {
  const lines = text.split(/\n+/).map((line) => line.replace(/\s+/g, ' ').trim()).filter(Boolean)
  const orderId = tidyOrderId(
    labelled(lines, /(?:order\s*(?:id|no\.?|number)|ऑर्डर\s*(?:संख्या|नंबर|आईडी|आई\.?डी)?)/i)
      ?? uniqueOrderId(text)
      ?? '',
  )
  const ticketNumber = labelled(lines, /(?:ticket(?:\s*(?:no\.?|number|id))?|tkt|complaint\s*(?:id|no)|टिकट(?:\s*संख्या)?)/i) ?? ''
  const item = labelled(lines, /(?:item(?!\s*price)|product|वस्तु|सामान)/i) ?? ''
  const company = labelled(lines, /(?:sold by|seller|store|shop|company|merchant|कंपनी|दुकान|विक्रेता)/i)
    ?? headerCompany(lines)
    ?? ''
  const amount = refundAmount(lines, text)
  const promisedDate = labelledDate(lines, /(?:promised(?:\s+refund)?(?:\s+date)?|refund date|refund by|expected refund|वादा(?:\s*तारीख)?|रिफंड\s*तारीख|वापसी\s*तारीख)/i) ?? ''
  const orderDate = labelledDate(lines, /(?:order date|ordered on|ऑर्डर की तारीख|ऑर्डर तारीख)/i) ?? ''
  return {
    company: cleanValue(company),
    item: cleanValue(item),
    orderId: cleanValue(orderId),
    amount,
    promisedDate,
    orderDate,
    ticketNumber: cleanValue(ticketNumber),
  }
}

function labelled(lines: string[], label: RegExp): string | null {
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    const same = line.match(new RegExp(`${label.source}\\s*[:\\-]?\\s*(.+)$`, label.flags))
    if (same?.[1] && !looksLikeLabelOnly(same[1])) return same[1].trim()
    if (new RegExp(`^${label.source}\\s*[:\\-]?$`, label.flags).test(line) && lines[i + 1] && !looksLikeLabelOnly(lines[i + 1])) {
      return lines[i + 1]
    }
  }
  return null
}

function labelledDate(lines: string[], label: RegExp): string | null {
  const value = labelled(lines, label)
  if (!value) return null
  return parseLooseDate(value) || null
}

function refundAmount(lines: string[], text: string): string {
  const labelledRefund = lines
    .map((line) => {
      if (!/(refund(?:\s+amount)?|amount promised|वापसी(?:\s*राशि)?|रिफंड(?:\s*राशि)?|वादा(?:\s*की गई)?\s*राशि)/i.test(line)) return ''
      return moneyIn(line)
    })
    .filter(Boolean)
  const uniqueLabelled = [...new Set(labelledRefund)]
  if (uniqueLabelled.length === 1) return uniqueLabelled[0]
  if (uniqueLabelled.length > 1) return ''
  const all = [...text.matchAll(/(?:₹|rs\.?|inr)\s*([0-9,]+(?:\.\d{1,2})?)/gi)].map((m) => m[1].replace(/,/g, ''))
  const unique = [...new Set(all)]
  return unique.length === 1 ? unique[0] : ''
}

function moneyIn(line: string): string {
  const match = line.match(/(?:₹|rs\.?|inr)\s*([0-9,]+(?:\.\d{1,2})?)/i) ?? line.match(/\b([0-9,]+\.\d{2})\b/)
  return match?.[1]?.replace(/,/g, '') ?? ''
}

function parseLooseDate(value: string): string {
  const iso = value.match(/\b(\d{4})-(\d{2})-(\d{2})\b/)
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`
  const numeric = value.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/)
  if (numeric) {
    const day = Number(numeric[1])
    const month = Number(numeric[2])
    if (day < 1 || day > 31 || month < 1 || month > 12) return ''
    const year = numeric[3].length === 2 ? `20${numeric[3]}` : numeric[3]
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  }
  const named = value.match(/\b(\d{1,2})\s+([A-Za-z\u0900-\u097F]{3,})\s+(\d{4})\b/)
  if (named) {
    const month = MONTHS[named[2].toLowerCase()] ?? MONTHS[named[2]]
    if (!month) return ''
    return `${named[3]}-${month}-${named[1].padStart(2, '0')}`
  }
  return ''
}

function uniqueOrderId(text: string): string | null {
  const found = [...text.matchAll(/\b([A-Z]{2,}[-]?\d{3,}|\d{3}-\d{7}-\d{7})\b/g)].map((m) => m[1].replace(/\s+/g, ''))
  const unique = [...new Set(found)]
  return unique.length === 1 ? unique[0] : null
}

function headerCompany(lines: string[]): string | null {
  const first = lines[0]
  if (!first || first.length < 3 || first.length > 32) return null
  if (GENERIC_HEAD.test(first)) return null
  if (/(order|refund|invoice|receipt|ऑर्डर|रिफंड|रसीद)/i.test(first)) return null
  if (/\d{3,}/.test(first)) return null
  const rest = lines.slice(1).join(' ')
  if (!/(order|refund|invoice|ऑर्डर|रिफंड)/i.test(rest)) return null
  return first
}

function looksLikeLabelOnly(value: string): boolean {
  return /^(id|no|number|date|amount|राशि|तारीख|संख्या)$/i.test(value.trim())
}

function tidyOrderId(value: string): string {
  const cleaned = cleanValue(value)
  // Letter prefixes are often read as 00. Leave that uncertain value blank.
  if (/^00[- ]?\d/.test(cleaned)) return ''
  return cleaned
}

function cleanValue(value: string): string {
  return value.replace(/^[\s:\-]+|[\s:\-]+$/g, '').slice(0, 80)
}
