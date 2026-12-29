/** Store money as integer paise to avoid floating-point drift. */

export function rupeesToPaise(input: string | number): number | null {
  if (typeof input === 'number') {
    if (!Number.isFinite(input) || input < 0) return null
    return Math.round(input * 100)
  }
  const cleaned = input.replace(/[₹,\s]/g, '').trim()
  if (!cleaned) return null
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null
  const [rupees, frac = ''] = cleaned.split('.')
  const paise = Number(rupees) * 100 + Number((frac + '00').slice(0, 2))
  if (!Number.isSafeInteger(paise)) return null
  return paise
}

export function formatInr(paise: number, lang: 'en' | 'hi' = 'en'): string {
  const sign = paise < 0 ? '-' : ''
  const abs = Math.abs(paise)
  const rupees = abs / 100
  const formatted = new Intl.NumberFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: abs % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rupees)
  return sign + formatted
}

export function recoveredPaise(receipts: { amountPaise: number }[]): number {
  return receipts.reduce((sum, r) => sum + r.amountPaise, 0)
}

export function owedPaise(promisedPaise: number, receipts: { amountPaise: number }[]): number {
  return Math.max(0, promisedPaise - recoveredPaise(receipts))
}

export function extraPaise(promisedPaise: number, receipts: { amountPaise: number }[]): number {
  if (promisedPaise <= 0) return 0
  return Math.max(0, recoveredPaise(receipts) - promisedPaise)
}

/** Plain rupee text for an input field, such as "1499" or "12.50". */
export function paiseToInput(paise: number): string {
  const rupees = Math.floor(paise / 100)
  const frac = paise % 100
  return frac === 0 ? String(rupees) : `${rupees}.${String(frac).padStart(2, '0')}`
}

export function isPartial(promisedPaise: number, receipts: { amountPaise: number }[]): boolean {
  const got = recoveredPaise(receipts)
  return got > 0 && got < promisedPaise
}

export function isFullyRecovered(promisedPaise: number, receipts: { amountPaise: number }[]): boolean {
  return promisedPaise > 0 && recoveredPaise(receipts) >= promisedPaise
}
