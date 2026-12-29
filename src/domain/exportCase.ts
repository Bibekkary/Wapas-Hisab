import { formatDisplayDate, formatTimelineWhen } from './dates'
import { formatInr } from './money'
import { timelineDetailFor } from './timelineText'
import { caseOwed, caseRecovered } from './totals'
import type { Lang, RefundCase } from './types'

export function caseShareText(c: RefundCase, lang: Lang): string {
  const lines = lang === 'hi'
    ? [
        `वापस हिसाब — मामला निर्यात`,
        `कंपनी: ${c.company}`,
        `ऑर्डर: ${c.orderId}`,
        `वस्तु: ${c.item}`,
        `वादा: ${formatInr(c.promisedPaise, lang)}`,
        `मिला: ${formatInr(caseRecovered(c), lang)}`,
        `बाकी: ${formatInr(caseOwed(c), lang)}`,
        `वादा तारीख: ${c.promisedDate ? formatDisplayDate(c.promisedDate) : 'दर्ज नहीं'}`,
        `टिकट: ${c.ticketNumber || '—'}`,
        '',
        'समयरेखा:',
        ...c.timeline.map((e) => `- ${formatTimelineWhen(e.at)}: ${timelineDetailFor(e.detail, lang)}`),
        '',
        'कॉल और चैट:',
        ...c.log.map((e) => `- ${formatTimelineWhen(e.at)} · ${channelHi(e.channel)} · ${e.summary}${e.reference ? ` · ${e.reference}` : ''}`),
        '',
        'यह सामान्य जानकारी है, कानूनी सलाह नहीं। राशि वापस मिलने की गारंटी नहीं है।',
      ]
    : [
        `Wapas Hisab — case export`,
        `Company: ${c.company}`,
        `Order: ${c.orderId}`,
        `Item: ${c.item}`,
        `Promised: ${formatInr(c.promisedPaise, lang)}`,
        `Received: ${formatInr(caseRecovered(c), lang)}`,
        `Still owed: ${formatInr(caseOwed(c), lang)}`,
        `Promised date: ${c.promisedDate ? formatDisplayDate(c.promisedDate) : 'not recorded'}`,
        `Ticket: ${c.ticketNumber || '—'}`,
        '',
        'Timeline:',
        ...c.timeline.map((e) => `- ${formatTimelineWhen(e.at)}: ${timelineDetailFor(e.detail, lang)}`),
        '',
        'Calls and chats:',
        ...c.log.map((e) => `- ${formatTimelineWhen(e.at)} · ${e.channel} · ${e.summary}${e.reference ? ` · ${e.reference}` : ''}`),
        '',
        'General information, not legal advice. Recovery of money is not promised.',
      ]
  return lines.join('\n')
}

export function casePrintHtml(c: RefundCase, lang: Lang): string {
  const title = lang === 'hi' ? 'वापस हिसाब — मामला' : 'Wapas Hisab — case'
  const text = caseShareText(c, lang)
    .split('\n')
    .map((line) => `<p>${escapeHtml(line) || '&nbsp;'}</p>`)
    .join('')
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>
  body { font-family: "Noto Sans", "Noto Sans Devanagari", sans-serif; color: #1a211e; margin: 24px; line-height: 1.45; }
  h1 { font-family: "Noto Serif", "Noto Serif Devanagari", serif; font-size: 22px; }
  p { margin: 0 0 6px; }
</style></head><body><h1>${escapeHtml(title)}</h1>${text}
<p>${lang === 'hi' ? 'सबूत की फ़ाइलें इस पृष्ठ पर संलग्न नहीं हैं। वे आपके फ़ोन पर रहती हैं।' : 'Evidence files are not attached to this page. They stay on your phone.'}</p>
</body></html>`
}

function channelHi(channel: RefundCase['log'][number]['channel']): string {
  if (channel === 'call') return 'कॉल'
  if (channel === 'chat') return 'चैट'
  if (channel === 'email') return 'ईमेल'
  return 'नोट'
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
