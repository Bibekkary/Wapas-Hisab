export interface SourceRecord {
  id: string
  title: string
  titleHi: string
  url: string
  checkedOn: string
  usedFor: string
  usedForHi: string
}

export const SOURCES_CHECKED_ON = '2026-12-29'

export const SOURCES: SourceRecord[] = [
  {
    id: 'ecommerce-2020',
    title: 'Consumer Protection (E-Commerce) Rules, 2020, G.S.R. 462(E), Gazette of India, 23 July 2020',
    titleHi: 'उपभोक्ता संरक्षण (ई-वाणिज्य) नियम, 2020, सा.का.नि. 462(अ), भारत का राजपत्र, 23 जुलाई 2020',
    url: 'https://consumeraffairs.gov.in/public/upload/files/E%20commerce%20rules_0_1732704315.pdf',
    checkedOn: SOURCES_CHECKED_ON,
    usedFor: 'Grievance officer display; acknowledgement within 48 hours; redress within one month; ticket numbers; refund of consideration in stated cases; accepted refunds within the period prescribed by RBI or other law, or a reasonable period.',
    usedForHi: 'शिकायत अधिकारी का प्रदर्शन; 48 घंटे में पावती; एक माह में निवारण; टिकट संख्या; कथित मामलों में प्रतिफल की वापसी; स्वीकृत रिफंड आरबीआई या अन्य विधि द्वारा निर्धारित अवधि, या युक्तियुक्त अवधि में।',
  },
  {
    id: 'ecommerce-2026',
    title: 'Consumer Protection (E-Commerce) (Amendment) Rules, 2026, G.S.R. 789(E), Gazette of India, 9 September 2026, in force 1 January 2027',
    titleHi: 'उपभोक्ता संरक्षण (ई-वाणिज्य) (संशोधन) नियम, 2026, सा.का.नि. 789(अ), भारत का राजपत्र, 9 सितम्बर 2026, 1 जनवरी 2027 से लागू',
    url: 'https://consumeraffairs.gov.in/public/upload/files/E%20Commerce%20Amendment%20Rules%202026_1789127949.pdf',
    checkedOn: SOURCES_CHECKED_ON,
    usedFor: 'From 1 January 2027, the grievance officer must still acknowledge within 48 hours and redress within one month, and must also give the complainant a copy of the complaint as recorded. E-commerce entities must become NCH convergence partners.',
    usedForHi: '1 जनवरी 2027 से शिकायत अधिकारी को 48 घंटे में पावती और एक माह में निवारण के साथ दर्ज शिकायत की प्रति भी देनी होगी। ई-वाणिज्य इकाइयों को एनसीएच अभिसरण भागीदार बनना होगा।',
  },
  {
    id: 'pib-2026',
    title: 'Press Information Bureau release, 10 September 2026: amended E-Commerce Rules in force from 1 January 2027',
    titleHi: 'प्रेस सूचना ब्यूरो विज्ञप्ति, 10 सितम्बर 2026: संशोधित ई-वाणिज्य नियम 1 जनवरी 2027 से लागू',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2308759&lang=1&reg=3',
    checkedOn: SOURCES_CHECKED_ON,
    usedFor: 'Confirms the commencement date and that the complainant is to receive a copy of the recorded complaint.',
    usedForHi: 'प्रारंभ तिथि और दर्ज शिकायत की प्रति मिलने की पुष्टि।',
  },
  {
    id: 'nch-contact',
    title: 'National Consumer Helpline contact page',
    titleHi: 'राष्ट्रीय उपभोक्ता हेल्पलाइन संपर्क पृष्ठ',
    url: 'https://consumerhelpline.gov.in/public/contact',
    checkedOn: SOURCES_CHECKED_ON,
    usedFor: 'Call 1915 or 1800 11 4000, daily except national holidays, 08:00–20:00. SMS and WhatsApp 8800001915. Email nch-ca@gov.in.',
    usedForHi: '1915 या 1800 11 4000, राष्ट्रीय अवकाश छोड़कर प्रतिदिन 08:00–20:00। एसएमएस और व्हाट्सऐप 8800001915। ईमेल nch-ca@gov.in।',
  },
  {
    id: 'nch-about',
    title: 'National Consumer Helpline About page',
    titleHi: 'राष्ट्रीय उपभोक्ता हेल्पलाइन परिचय पृष्ठ',
    url: 'https://consumerhelpline.gov.in/public/about',
    checkedOn: SOURCES_CHECKED_ON,
    usedFor: 'NCH is a pre-litigation route. A docket number is issued. The page says redress may take up to a maximum of 30 days. Registering does not guarantee a remedy. If unsatisfied, the consumer may approach the appropriate Consumer Commission.',
    usedForHi: 'एनसीएच मुकदमे से पहले का मार्ग है। डॉकेट संख्या मिलती है। पृष्ठ कहता है कि निवारण में अधिकतम 30 दिन लग सकते हैं। पंजीकरण से उपचार की गारंटी नहीं। असंतुष्ट होने पर उपयुक्त उपभोक्ता आयोग जा सकते हैं।',
  },
  {
    id: 'doa-nch',
    title: 'Department of Consumer Affairs, National Consumer Helpline page, updated 11 March 2026',
    titleHi: 'उपभोक्ता मामले विभाग, राष्ट्रीय उपभोक्ता हेल्पलाइन पृष्ठ, अद्यतन 11 मार्च 2026',
    url: 'https://consumeraffairs.gov.in/pages/nch',
    checkedOn: SOURCES_CHECKED_ON,
    usedFor: '1915 in 17 languages; portal consumerhelpline.gov.in; hours 8 AM to 8 PM except national holidays; callback facility mentioned for 8 PM to 8 AM.',
    usedForHi: '17 भाषाओं में 1915; पोर्टल consumerhelpline.gov.in; राष्ट्रीय अवकाश छोड़कर सुबह 8 से रात 8; रात 8 से सुबह 8 कॉलबैक सुविधा का उल्लेख।',
  },
  {
    id: 'ejagriti',
    title: 'e-Jagriti portal and FAQ',
    titleHi: 'ई-जागृति पोर्टल और सामान्य प्रश्न',
    url: 'https://e-jagriti.gov.in/faq',
    checkedOn: SOURCES_CHECKED_ON,
    usedFor: 'Official filing portal. Advocate is not mandatory. Notarised affidavit is mandatory. Fee depends on the value of goods or services paid as consideration. Help: 011-2430-5703 / 5728 / 5766, helpdesk-ejagriti@nic.in.',
    usedForHi: 'आधिकारिक दाखिला पोर्टल। अधिवक्ता अनिवार्य नहीं। नोटरी शपथ-पत्र अनिवार्य। शुल्क भुगतान किए गए प्रतिफल पर निर्भर। सहायता: 011-2430-5703 / 5728 / 5766, helpdesk-ejagriti@nic.in।',
  },
  {
    id: 'cpa-69',
    title: 'Consumer Protection Act, 2019, section 69, Gazette text published by NCDRC',
    titleHi: 'उपभोक्ता संरक्षण अधिनियम, 2019, धारा 69, एनसीडीआरसी द्वारा प्रकाशित राजपत्र पाठ',
    url: 'https://ncdrc.nic.in/backend/uploads/pdfs/bareActsPDF/CPA2019.pdf',
    checkedOn: SOURCES_CHECKED_ON,
    usedFor: 'A complaint is generally not admitted unless filed within two years from the date the cause of action arose. Delay may be condoned if sufficient cause is shown and reasons are recorded.',
    usedForHi: 'शिकायत सामान्यतः तब तक स्वीकार नहीं होती जब तक कार्रवाई के कारण की तारीख से दो वर्ष के भीतर दाखिल न हो। पर्याप्त कारण पर विलंब माफ हो सकता है और कारण दर्ज होते हैं।',
  },
  {
    id: 'gca-month',
    title: 'General Clauses Act, 1897, section 3(35), Income Tax Department text',
    titleHi: 'साधारण खंड अधिनियम, 1897, धारा 3(35), आयकर विभाग पाठ',
    url: 'https://wm.incometaxindia.gov.in/w/section-3-172',
    checkedOn: SOURCES_CHECKED_ON,
    usedFor: '“Month” means a month reckoned according to the British calendar. Used to compute “one month” from the complaint date, including month-end clamping.',
    usedForHi: '“माह” का अर्थ ब्रिटिश कैलेंडर के अनुसार माह है। शिकायत तारीख से “एक माह” गिनने और माह-अंत समायोजन के लिए उपयोग।',
  },
  {
    id: 'rbi-2026',
    title: 'Reserve Bank of India (Digital Payments – Customer Protection) Directions, 2026, 24 December 2026',
    titleHi: 'भारतीय रिज़र्व बैंक (डिजिटल भुगतान – ग्राहक संरक्षण) निर्देश, 2026, 24 दिसम्बर 2026',
    url: 'https://rbi.org.in/scripts/BS_ViewMasDirections.aspx?id=13807',
    checkedOn: SOURCES_CHECKED_ON,
    usedFor: 'Failed-transaction turnaround times only. These apply when a payment failed, not to an ordinary return refund after a successful purchase. Shown only as a separate note.',
    usedForHi: 'केवल विफल लेनदेन की समय-सीमा। ये तब लागू होते हैं जब भुगतान विफल हुआ हो, सफल खरीद के बाद सामान्य वापसी रिफंड पर नहीं। अलग नोट के रूप में दिखाया गया।',
  },
]

export const UNVERIFIED_LEFT_OUT = [
  {
    en: 'No single official refund deadline in days was found for every accepted e-commerce return. Rule 4(10) points to RBI or other law, or a reasonable period. The app therefore tracks the date the company promised, and does not invent a universal refund turnaround time.',
    hi: 'हर स्वीकृत ई-वाणिज्य वापसी के लिए दिनों में एक आधिकारिक रिफंड समय-सीमा नहीं मिली। नियम 4(10) आरबीआई या अन्य विधि, या युक्तियुक्त अवधि की ओर इशारा करता है। इसलिए ऐप कंपनी द्वारा वादा की गई तारीख रखता है और कोई सार्वभौमिक समय-सीमा नहीं गढ़ता।',
  },
  {
    en: 'Company grievance-officer emails and phone numbers are not stored. The rules require the platform to display them.',
    hi: 'कंपनी के शिकायत अधिकारी के ईमेल और फ़ोन नंबर यहाँ नहीं रखे गए। नियम मंच पर उन्हें दिखाने को कहते हैं।',
  },
  {
    en: 'The RBI table row for card-not-present e-commerce failed payments was incomplete in the fetched page text, so no card-not-present day-count is stated in the app.',
    hi: 'आरबीआई तालिका की कार्ड-नॉट-प्रेजेंट ई-वाणिज्य पंक्ति प्राप्त पाठ में अधूरी थी, इसलिए ऐप में उसकी दिन-गिनती नहीं लिखी गई।',
  },
  {
    en: 'NCH “maximum of 30 days” is the helpline’s own description of its process, not a substitute for the e-commerce rules’ one-month grievance period.',
    hi: 'एनसीएच का “अधिकतम 30 दिन” हेल्पलाइन की अपनी प्रक्रिया का वर्णन है। यह ई-वाणिज्य नियमों की एक-माह शिकायत अवधि का विकल्प नहीं है।',
  },
]
