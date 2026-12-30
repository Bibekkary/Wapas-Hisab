import { acknowledgementDeadline, promisedDeadline, resolutionDeadline } from './deadlines'
import { istDate } from './dates'
import { caseOwed } from './totals'
import type { EscalationStep, Lang, RefundCase } from './types'

export interface NextAction {
  step: EscalationStep | 'record' | 'done'
  title: Record<Lang, string>
  detail: Record<Lang, string>
}

const ORDER: EscalationStep[] = ['support', 'grievance', 'nch', 'ejagriti']

export function nextEscalation(step: EscalationStep): EscalationStep | null {
  const i = ORDER.indexOf(step)
  return i >= 0 && i < ORDER.length - 1 ? ORDER[i + 1] : null
}

export function suggestNextAction(c: RefundCase, now: Date = new Date()): NextAction {
  const owed = caseOwed(c)
  if (owed <= 0 || c.status === 'recovered' || c.status === 'closed') {
    return {
      step: 'done',
      title: { en: 'Nothing left to chase', hi: 'अब कुछ बाकी नहीं' },
      detail: {
        en: 'This case has no remaining amount, or you closed it. Keep the PDF if you may need it later.',
        hi: 'इस मामले में कोई राशि बाकी नहीं है, या आपने इसे बंद कर दिया है। ज़रूरत हो तो पीडीएफ़ रख लें।',
      },
    }
  }

  const today = istDate(now)
  const promised = c.promisedDate ? promisedDeadline(c.promisedDate, today) : null
  const ack = c.complaintDate ? acknowledgementDeadline(c.complaintDate, c.complaintTime, now) : null
  const resolution = c.complaintDate ? resolutionDeadline(c.complaintDate, today) : null
  const acknowledged = c.timeline.some((e) => e.kind === 'acknowledged')

  if (!c.complaintDate && c.escalation === 'support') {
    return {
      step: 'support',
      title: { en: 'Write to company support', hi: 'कंपनी सहायता को लिखें' },
      detail: {
        en: 'Copy the support draft, send it yourself, and save the ticket number here.',
        hi: 'सहायता वाला मसौदा कॉपी करें, खुद भेजें, और टिकट नंबर यहाँ लिखें।',
      },
    }
  }

  if (ack && ack.state === 'late' && !acknowledged && (c.escalation === 'support' || c.escalation === 'grievance')) {
    return {
      step: 'grievance',
      title: { en: 'Ask the grievance officer', hi: 'शिकायत अधिकारी से पूछें' },
      detail: {
        en: 'No acknowledgement is recorded within 48 hours. Find the grievance officer on the company platform and send the draft yourself.',
        hi: '48 घंटे में शिकायत मिलने की पुष्टि दर्ज नहीं है। कंपनी के ऐप या वेबसाइट पर शिकायत अधिकारी खोजें और मसौदा खुद भेजें।',
      },
    }
  }

  if (resolution && resolution.state === 'late' && (c.escalation === 'support' || c.escalation === 'grievance')) {
    return {
      step: 'nch',
      title: { en: 'Take it to National Consumer Helpline', hi: 'राष्ट्रीय उपभोक्ता हेल्पलाइन पर जाएँ' },
      detail: {
        en: 'One calendar month has passed since the complaint date and money is still owed. Call 1915 or use consumerhelpline.gov.in yourself.',
        hi: 'शिकायत की तारीख से एक महीना बीत चुका है और राशि अभी बाकी है। 1915 पर कॉल करें या consumerhelpline.gov.in खुद खोलें।',
      },
    }
  }

  if (c.escalation === 'nch') {
    return {
      step: 'nch',
      title: { en: 'Follow the helpline docket', hi: 'हेल्पलाइन की डॉकेट संख्या रखें' },
      detail: {
        en: 'Save the docket number. If you are not satisfied, the next step is a consumer commission complaint on e-Jagriti. This app does not file it.',
        hi: 'डॉकेट नंबर लिख लें। संतोष न हो तो अगला कदम ई-जागृति पर उपभोक्ता आयोग में शिकायत है। यह ऐप उसे दाखिल नहीं करता।',
      },
    }
  }

  if (c.escalation === 'ejagriti') {
    return {
      step: 'ejagriti',
      title: { en: 'Prepare the e-Jagriti filing yourself', hi: 'ई-जागृति दाखिला स्वयं तैयार करें' },
      detail: {
        en: 'Use the draft as a fact sheet. Filing, fees and a notarised affidavit are done by you on e-jagriti.gov.in.',
        hi: 'मसौदे को तथ्यों की सूची की तरह इस्तेमाल करें। दाखिला, शुल्क और नोटरी वाला हलफनामा e-jagriti.gov.in पर खुद करना होता है।',
      },
    }
  }

  if (promised && promised.state === 'late') {
    return {
      step: c.escalation,
      title: { en: 'The promised date has passed', hi: 'वादे की तारीख बीत चुकी है' },
      detail: {
        en: 'Record any part-payment, then send the next draft yourself if the company has not paid the rest.',
        hi: 'अगर कुछ पैसा आया हो तो उसे लिखें। बाकी राशि न आई हो तो अगला मसौदा खुद भेजें।',
      },
    }
  }

  if (promised && (promised.state === 'upcoming' || promised.state === 'due_today')) {
    return {
      step: 'record',
      title: {
        en: promised.state === 'due_today' ? 'Promised for today' : 'Wait for the promised date',
        hi: promised.state === 'due_today' ? 'आज का वादा है' : 'वादे की तारीख तक प्रतीक्षा करें',
      },
      detail: {
        en: 'Keep the ticket number and screenshots. If the money is short or missing after that date, escalate.',
        hi: 'टिकट नंबर और स्क्रीनशॉट रखें। उस तारीख के बाद राशि कम आए या न आए तो आगे बढ़ें।',
      },
    }
  }

  return {
    step: c.escalation,
    title: { en: 'Record what happened next', hi: 'आगे जो हुआ वह लिखें' },
    detail: {
      en: 'Add the promised date if the company gave one, or send the support draft yourself.',
      hi: 'कंपनी ने तारीख दी हो तो उसे जोड़ें, या सहायता वाला मसौदा खुद भेजें।',
    },
  }
}
