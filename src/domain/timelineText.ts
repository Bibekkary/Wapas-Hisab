import type { Lang } from './types'

const EXACT: Record<string, { en: string; hi: string }> = {
  'Case added.': { en: 'Case added.', hi: 'मामला जोड़ा गया।' },
  'मामला जोड़ा गया।': { en: 'Case added.', hi: 'मामला जोड़ा गया।' },
  'Acknowledgement recorded.': { en: 'Acknowledgement recorded.', hi: 'शिकायत मिलने की पुष्टि लिखी गई।' },
  'शिकायत मिलने की पुष्टि लिखी गई।': { en: 'Acknowledgement recorded.', hi: 'शिकायत मिलने की पुष्टि लिखी गई।' },
  'पावती दर्ज की गई।': { en: 'Acknowledgement recorded.', hi: 'शिकायत मिलने की पुष्टि लिखी गई।' },
  'Order placed (sample).': { en: 'Order placed (sample).', hi: 'ऑर्डर दिया गया (नमूना)।' },
  'Promised refund date passed (sample).': { en: 'Promised refund date passed (sample).', hi: 'रिफंड की वादा तारीख बीत गई (नमूना)।' },
  'Complaint raised with support (sample).': { en: 'Complaint raised with support (sample).', hi: 'सहायता से शिकायत की गई (नमूना)।' },
  'Partial refund recorded (sample).': { en: 'Partial refund recorded (sample).', hi: 'कुछ रिफंड लिखा गया (नमूना)।' },
  'Company support': { en: 'Company support', hi: 'कंपनी सहायता' },
  'कंपनी सहायता': { en: 'Company support', hi: 'कंपनी सहायता' },
  'Grievance officer': { en: 'Grievance officer', hi: 'शिकायत अधिकारी' },
  'शिकायत अधिकारी': { en: 'Grievance officer', hi: 'शिकायत अधिकारी' },
  'National Consumer Helpline': { en: 'National Consumer Helpline', hi: 'राष्ट्रीय उपभोक्ता हेल्पलाइन' },
  'राष्ट्रीय उपभोक्ता हेल्पलाइन': { en: 'National Consumer Helpline', hi: 'राष्ट्रीय उपभोक्ता हेल्पलाइन' },
  'e-Jagriti': { en: 'e-Jagriti', hi: 'ई-जागृति' },
  'ई-जागृति': { en: 'e-Jagriti', hi: 'ई-जागृति' },
}

const PREFIXES: Array<{ en: string; hi: string }> = [
  { en: 'Money received: ', hi: 'राशि मिली: ' },
  { en: 'Evidence added: ', hi: 'सबूत जोड़ा: ' },
  { en: 'Call: ', hi: 'कॉल: ' },
  { en: 'Chat: ', hi: 'चैट: ' },
  { en: 'Email: ', hi: 'ईमेल: ' },
  { en: 'Note: ', hi: 'नोट: ' },
  { en: 'call: ', hi: 'कॉल: ' },
  { en: 'chat: ', hi: 'चैट: ' },
  { en: 'email: ', hi: 'ईमेल: ' },
  { en: 'note: ', hi: 'नोट: ' },
]

/** Translate app-written timeline lines. Leave any other text unchanged. */
export function timelineDetailFor(detail: string, lang: Lang): string {
  const exact = EXACT[detail]
  if (exact) return exact[lang]
  for (const prefix of PREFIXES) {
    if (detail.startsWith(prefix.en)) return `${prefix[lang]}${detail.slice(prefix.en.length)}`
    if (detail.startsWith(prefix.hi)) return `${prefix[lang]}${detail.slice(prefix.hi.length)}`
  }
  return detail
}
