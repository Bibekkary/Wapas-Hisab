import { formatDisplayDate } from './dates'
import { formatInr, owedPaise, recoveredPaise } from './money'
import type { EscalationStep, Lang, RefundCase } from './types'

export interface Draft {
  step: EscalationStep
  lang: Lang
  subject: string
  body: string
}

export function draftGaps(c: RefundCase): Array<'orderId' | 'item' | 'promisedDate'> {
  const gaps: Array<'orderId' | 'item' | 'promisedDate'> = []
  if (!c.orderId.trim()) gaps.push('orderId')
  if (!c.item.trim()) gaps.push('item')
  if (!c.promisedDate.trim()) gaps.push('promisedDate')
  return gaps
}

export function draftPlaceholders(text: string): string[] {
  return [...text.matchAll(/\[[^\]\n]+\]/g)].map((match) => match[0])
}

function facts(c: RefundCase, lang: Lang) {
  const owed = owedPaise(c.promisedPaise, c.receipts)
  const got = recoveredPaise(c.receipts)
  return {
    company: c.company.trim(),
    orderId: c.orderId.trim(),
    item: c.item.trim(),
    promised: formatInr(c.promisedPaise, lang),
    recovered: formatInr(got, lang),
    owed: formatInr(owed, lang),
    promisedDate: c.promisedDate ? formatDisplayDate(c.promisedDate) : '',
    orderDate: c.orderDate ? formatDisplayDate(c.orderDate) : '',
    complaintDate: c.complaintDate ? formatDisplayDate(c.complaintDate) : '',
    ticket: c.ticketNumber.trim(),
    problem: c.problemNote.trim() || problemLabel(c.problem, lang),
  }
}

function problemLabel(kind: RefundCase['problem'], lang: Lang): string {
  const map = {
    refund_missing: { en: 'the refund has not arrived', hi: 'रिफंड नहीं आया है' },
    refund_short: { en: 'the refund came short', hi: 'रिफंड कम आया है' },
    return_stuck: { en: 'the return or pickup is stuck', hi: 'वापसी या पिकअप अटका है' },
    cancelled_no_refund: { en: 'the order was cancelled and the refund has not arrived', hi: 'ऑर्डर रद्द हुआ और रिफंड नहीं आया' },
    other: { en: 'there is a refund problem', hi: 'रिफंड में दिक्कत है' },
  }
  return map[kind][lang]
}

function factLines(f: ReturnType<typeof facts>, lang: Lang): string {
  const rows = lang === 'hi'
    ? [
        f.company ? `कंपनी: ${f.company}` : '',
        f.orderId ? `ऑर्डर संख्या: ${f.orderId}` : '',
        f.item ? `सामान: ${f.item}` : '',
        f.orderDate ? `ऑर्डर की तारीख: ${f.orderDate}` : '',
        `वादा की गई राशि: ${f.promised}`,
        `अब तक मिली राशि: ${f.recovered}`,
        `अभी बाकी राशि: ${f.owed}`,
        f.promisedDate ? `रिफंड की वादा तारीख: ${f.promisedDate}` : '',
        f.complaintDate ? `शिकायत की तारीख: ${f.complaintDate}` : '',
        f.ticket ? `टिकट संख्या: ${f.ticket}` : '',
        `क्या हुआ: ${f.problem}`,
      ]
    : [
        f.company ? `Company: ${f.company}` : '',
        f.orderId ? `Order ID: ${f.orderId}` : '',
        f.item ? `Item: ${f.item}` : '',
        f.orderDate ? `Order date: ${f.orderDate}` : '',
        `Amount promised: ${f.promised}`,
        `Amount received so far: ${f.recovered}`,
        `Amount still owed: ${f.owed}`,
        f.promisedDate ? `Promised refund date: ${f.promisedDate}` : '',
        f.complaintDate ? `Earlier complaint date: ${f.complaintDate}` : '',
        f.ticket ? `Ticket or reference: ${f.ticket}` : '',
        `What went wrong: ${f.problem}`,
      ]
  return rows.filter(Boolean).join('\n')
}

export function generateDraft(c: RefundCase, step: EscalationStep, lang: Lang): Draft {
  const f = facts(c, lang)
  const shared = factLines(f, lang)
  if (lang === 'hi') return hindiDraft(step, f, shared)
  return englishDraft(step, f, shared)
}

function englishSubject(step: EscalationStep, orderId: string): string {
  if (step === 'support') return orderId ? `Refund request for order ${orderId}` : 'Refund request'
  if (step === 'grievance') return orderId ? `Grievance: unpaid refund for order ${orderId}` : 'Grievance: unpaid refund'
  if (step === 'nch') return orderId ? `National Consumer Helpline note: refund for order ${orderId}` : 'National Consumer Helpline note: unpaid refund'
  return orderId ? `Fact sheet for a consumer complaint: order ${orderId}` : 'Fact sheet for a consumer complaint'
}

function hindiSubject(step: EscalationStep, orderId: string): string {
  if (step === 'support') return orderId ? `ऑर्डर ${orderId} के रिफंड के बारे में` : 'रिफंड के बारे में'
  if (step === 'grievance') return orderId ? `शिकायत: ऑर्डर ${orderId} का बाकी रिफंड` : 'शिकायत: बाकी रिफंड'
  if (step === 'nch') return orderId ? `राष्ट्रीय उपभोक्ता हेल्पलाइन: ऑर्डर ${orderId} का रिफंड` : 'राष्ट्रीय उपभोक्ता हेल्पलाइन: बाकी रिफंड'
  return orderId ? `उपभोक्ता शिकायत के तथ्य: ऑर्डर ${orderId}` : 'उपभोक्ता शिकायत के तथ्य'
}

function englishDraft(step: EscalationStep, f: ReturnType<typeof facts>, shared: string): Draft {
  const subject = englishSubject(step, f.orderId)
  if (step === 'support') {
    return {
      step,
      lang: 'en',
      subject,
      body: `Hello,\n\nI am writing about a refund on my order. Please share an update and pay the amount still owed.\n\n${shared}\n\nPlease confirm the refund status, the amount you will pay, and the date it will be credited. If a ticket already exists, please reply on that ticket.\n\nThank you.\n[Your name]\n[Your phone or email]`,
    }
  }
  if (step === 'grievance') {
    return {
      step,
      lang: 'en',
      subject,
      body: `Hello,\n\nI am writing to the grievance officer about this order. I have already contacted customer support.\n\n${shared}\n\nPlease acknowledge this complaint and share a copy of the complaint as recorded. Please also say when the unpaid amount will be refunded.\n\nThis message uses only the facts in my notes. I am sending it myself.\n\nThank you.\n[Your name]\n[Your phone or email]`,
    }
  }
  if (step === 'nch') {
    return {
      step,
      lang: 'en',
      subject,
      body: `Facts for a National Consumer Helpline grievance. I will submit this myself on 1915, consumerhelpline.gov.in, or another official NCH channel.\n\n${shared}\n\nI contacted the company and, where it applies, the grievance officer. The unpaid amount is still outstanding. I am asking for a refund of the amount still owed.\n\n[Your name]\n[Your address]\n[Your phone or email]`,
    }
  }
  return {
    step,
    lang: 'en',
    subject,
    body: `Fact sheet to help prepare a consumer complaint. I will file it myself on e-jagriti.gov.in if I choose to. This is not a filed complaint.\n\n${shared}\n\nRelief sought: refund of the amount still owed, as recorded above.\n\nA notarised affidavit is required for filing. An advocate is not mandatory. A complaint is generally filed within two years from the cause of action, and the Consumer Commission may condone delay if sufficient cause is shown.\n\n[Your name]\n[Your address]\n[Opposite party name and address, as shown on the invoice or platform]`,
  }
}

function hindiDraft(step: EscalationStep, f: ReturnType<typeof facts>, shared: string): Draft {
  const subject = hindiSubject(step, f.orderId)
  if (step === 'support') {
    return {
      step,
      lang: 'hi',
      subject,
      body: `नमस्कार,\n\nमेरे ऑर्डर का रिफंड अभी बाकी है। कृपया बताएँ कि पैसा कब आएगा।\n\n${shared}\n\nकृपया रिफंड की स्थिति, दी जाने वाली राशि, और पैसा आने की तारीख बताएँ। अगर टिकट पहले से बना है, तो उसी पर जवाब दें।\n\nधन्यवाद।\n[आपका नाम]\n[आपका फ़ोन या ईमेल]`,
    }
  }
  if (step === 'grievance') {
    return {
      step,
      lang: 'hi',
      subject,
      body: `नमस्कार,\n\nयह संदेश शिकायत अधिकारी के लिए है। ग्राहक सहायता से पहले बात हो चुकी है।\n\n${shared}\n\nकृपया शिकायत मिलने की पुष्टि दें, और दर्ज शिकायत की कॉपी भेजें। यह भी बताएँ कि बाकी राशि कब लौटेगी।\n\nइस संदेश में सिर्फ़ वही बातें हैं जो नोट में दर्ज हैं। यह संदेश खुद भेजा जा रहा है।\n\nधन्यवाद।\n[आपका नाम]\n[आपका फ़ोन या ईमेल]`,
    }
  }
  if (step === 'nch') {
    return {
      step,
      lang: 'hi',
      subject,
      body: `राष्ट्रीय उपभोक्ता हेल्पलाइन के लिए तथ्य। यह शिकायत 1915, consumerhelpline.gov.in या हेल्पलाइन के दूसरे सरकारी माध्यम से खुद दर्ज की जाएगी।\n\n${shared}\n\nकंपनी से, और जहाँ लागू हो शिकायत अधिकारी से, संपर्क हो चुका है। बाकी राशि अभी नहीं मिली है। बाकी राशि का रिफंड चाहिए।\n\n[आपका नाम]\n[आपका पता]\n[आपका फ़ोन या ईमेल]`,
    }
  }
  return {
    step,
    lang: 'hi',
    subject,
    body: `उपभोक्ता शिकायत तैयार करने के लिए तथ्य। अगर ज़रूरत हो तो यह शिकायत e-jagriti.gov.in पर खुद दाखिल की जाएगी। यह दाखिल शिकायत नहीं है।\n\n${shared}\n\nमाँगी गई राहत: ऊपर लिखी बाकी राशि का रिफंड।\n\nदाखिले के लिए नोटरी वाला हलफनामा ज़रूरी है। वकील रखना ज़रूरी नहीं है। शिकायत आम तौर पर वजह बनने की तारीख से दो साल के अंदर दाखिल करनी होती है। सही वजह हो तो आयोग देरी माफ़ कर सकता है।\n\n[आपका नाम]\n[आपका पता]\n[दूसरे पक्ष का नाम और पता, जैसा बिल या ऐप पर लिखा हो]`,
  }
}

export function draftContainsInventedThreat(text: string): boolean {
  return /\b(sue you|legal action will|police|criminal|cheat|fraudster)\b/i.test(text)
}
