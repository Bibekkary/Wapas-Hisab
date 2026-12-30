import { useEffect, useMemo, useRef, useState } from 'react'
import { buildBackup, restoreBackup } from './domain/backup'
import { acknowledgementDeadline, amendmentInForce, caseIsLate, promisedDeadline, resolutionDeadline } from './domain/deadlines'
import { caseShareText } from './domain/exportCase'
import { caseCalendar } from './domain/ics'
import { daysBetween, formatDisplayDate, formatTimelineWhen, isIsoTime, istDate, parseIndianDate, uid } from './domain/dates'
import { draftGaps, draftPlaceholders, generateDraft } from './domain/drafts'
import { extraPaise, formatInr, paiseToInput, rupeesToPaise } from './domain/money'
import { addReceipt, editReceipt, overpaymentFor, removeReceipt } from './domain/receipts'
import { suggestNextAction } from './domain/nextAction'
import { casePdf } from './domain/pdf'
import { sampleCases } from './domain/sample'
import { SOURCES, UNVERIFIED_LEFT_OUT } from './domain/sources'
import { caseOwed, caseRecovered, deriveStatus, ledgerTotals } from './domain/totals'
import type {
  AppSettings,
  EscalationStep,
  EvidenceItem,
  Lang,
  LogEntry,
  ProblemKind,
  RefundCase,
  RefundReceipt,
} from './domain/types'
import { downloadBlob, downloadText } from './download'
import { Icon } from './icons'
import { t } from './i18n/strings'
import { readScreenshot, type OcrField } from './ocr'
import {
  DEFAULT_SETTINGS,
  deleteCase,
  loadCases,
  loadSettings,
  saveAllCases,
  saveCase,
  saveSettings,
  wipeAll,
} from './storage/db'

type Route =
  | { name: 'home' }
  | { name: 'add' }
  | { name: 'case'; id: string }
  | { name: 'draft'; id: string; step: EscalationStep }
  | { name: 'settings' }
  | { name: 'sources' }

const STEPS: EscalationStep[] = ['support', 'grievance', 'nch', 'ejagriti']

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [cases, setCases] = useState<RefundCase[]>([])
  const [route, setRoute] = useState<Route>({ name: 'home' })
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const copy = t(settings.lang)

  useEffect(() => {
    Promise.all([loadSettings(), loadCases()])
      .then(([s, c]) => {
        setSettings(s)
        setCases(c)
        setReady(true)
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : copy.errorTitle)
        setReady(true)
      })
  }, [])

  useEffect(() => {
    document.documentElement.lang = settings.lang
    document.documentElement.dataset.theme = settings.theme
    document.title = settings.lang === 'hi' ? 'वापस हिसाब' : 'Wapas Hisab'
  }, [settings.lang, settings.theme])

  useEffect(() => {
    if (!settings.remindersEnabled || !('Notification' in window) || Notification.permission !== 'granted') return
    const now = new Date()
    const late = cases.filter((c) =>
      caseIsLate({
        promisedDate: c.promisedDate,
        complaintDate: c.complaintDate,
        complaintTime: c.complaintTime,
        stillOwed: caseOwed(c) > 0,
        acknowledged: c.timeline.some((e) => e.kind === 'acknowledged'),
        now,
      }),
    )
    if (late.length === 0) return
    const key = `wh-notified-${istDate(now)}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
    new Notification(settings.lang === 'hi' ? 'वापस हिसाब' : 'Wapas Hisab', {
      body:
        settings.lang === 'hi'
          ? `${late.length} मामले में राशि बाकी है और कोई तारीख बीत चुकी है।`
          : `${late.length} case(s) still owed and a date has passed.`,
    })
  }, [cases, settings.remindersEnabled, settings.lang])

  useEffect(() => {
    setToast('')
  }, [route])

  function flash(message: string) {
    setToast(message)
    window.setTimeout(() => setToast(''), 1800)
  }

  async function persistSettings(next: AppSettings) {
    setSettings(next)
    await saveSettings(next)
  }

  async function persistCase(next: RefundCase) {
    const stamped = { ...next, status: deriveStatus(next), updatedAt: new Date().toISOString() }
    await saveCase(stamped)
    setCases((prev) => {
      const others = prev.filter((c) => c.id !== stamped.id)
      return [stamped, ...others].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    })
  }

  if (!ready) {
    return (
      <div className="app">
        <p className="muted">Wapas Hisab</p>
      </div>
    )
  }

  if (!settings.onboarded) {
    return (
      <Onboarding
        lang={settings.lang}
        theme={settings.theme}
        onLang={(lang) => persistSettings({ ...settings, lang })}
        onDone={() => persistSettings({ ...settings, onboarded: true })}
      />
    )
  }

  const current = route.name === 'case' || route.name === 'draft' ? cases.find((c) => c.id === route.id) : undefined

  return (
    <div className="app">
      {error ? <p className="panel">{copy.errorTitle}: {error}</p> : null}
      {route.name === 'home' && (
        <Home
          copy={copy}
          lang={settings.lang}
          theme={settings.theme}
          cases={cases}
          onOpen={(id) => setRoute({ name: 'case', id })}
          onAdd={() => setRoute({ name: 'add' })}
          onToggleLang={() => persistSettings({ ...settings, lang: settings.lang === 'en' ? 'hi' : 'en' })}
          onToggleTheme={() => persistSettings({ ...settings, theme: settings.theme === 'light' ? 'dark' : 'light' })}
          onSample={async () => {
            const next = [...sampleCases(), ...cases.filter((c) => !c.sample)]
            await saveAllCases(next)
            setCases(next)
          }}
          onClearSample={async () => {
            const next = cases.filter((c) => !c.sample)
            await saveAllCases(next)
            setCases(next)
          }}
        />
      )}
      {route.name === 'add' && (
        <AddCase
          copy={copy}
          lang={settings.lang}
          onCancel={() => setRoute({ name: 'home' })}
          onSave={async (created) => {
            await persistCase(created)
            setRoute({ name: 'case', id: created.id })
          }}
        />
      )}
      {route.name === 'case' && current && (
        <CaseView
          copy={copy}
          lang={settings.lang}
          item={current}
          onBack={() => setRoute({ name: 'home' })}
          onChange={persistCase}
          onDraft={(step) => setRoute({ name: 'draft', id: current.id, step })}
          onDelete={async () => {
            await deleteCase(current.id)
            setCases((prev) => prev.filter((c) => c.id !== current.id))
            setRoute({ name: 'home' })
          }}
          flash={flash}
        />
      )}
      {route.name === 'draft' && current && (
        <DraftView
          copy={copy}
          lang={settings.lang}
          item={current}
          step={route.step}
          onBack={() => setRoute({ name: 'case', id: current.id })}
          onChange={persistCase}
          onCopied={() => flash(copy.copied)}
        />
      )}
      {route.name === 'settings' && (
        <SettingsView
          copy={copy}
          settings={settings}
          cases={cases}
          onChange={persistSettings}
          onRestore={async (nextCases, nextSettings) => {
            await saveAllCases(nextCases)
            await saveSettings(nextSettings)
            setCases(nextCases)
            setSettings(nextSettings)
            flash(copy.restored)
          }}
          onWipe={async () => {
            await wipeAll()
            setCases([])
            setSettings({ ...DEFAULT_SETTINGS, onboarded: true, lang: settings.lang, theme: settings.theme })
            flash(copy.deleted)
          }}
          onSources={() => setRoute({ name: 'sources' })}
        />
      )}
      {route.name === 'sources' && (
        <SourcesView copy={copy} lang={settings.lang} onBack={() => setRoute({ name: 'settings' })} />
      )}

      <nav className="thumbbar" aria-label={copy.home}>
        <button className="nav-btn" aria-current={route.name === 'home' ? 'page' : undefined} onClick={() => setRoute({ name: 'home' })}>
          <Icon name="home" />
          {copy.home}
        </button>
        <button className="nav-btn" aria-current={route.name === 'add' ? 'page' : undefined} onClick={() => setRoute({ name: 'add' })}>
          <Icon name="plus" />
          {copy.navAdd}
        </button>
        <button
          className="nav-btn"
          aria-current={route.name === 'settings' || route.name === 'sources' ? 'page' : undefined}
          onClick={() => setRoute({ name: 'settings' })}
        >
          <Icon name="gear" />
          {copy.settings}
        </button>
      </nav>
      {toast ? <div className="toast" role="status">{toast}</div> : null}
    </div>
  )
}

function Onboarding({
  lang,
  theme,
  onLang,
  onDone,
}: {
  lang: Lang
  theme: AppSettings['theme']
  onLang: (lang: Lang) => void
  onDone: () => void
}) {
  const copy = t(lang)
  const [step, setStep] = useState(0)
  const slides = [
    [copy.onboarding1Title, copy.onboarding1Body],
    [copy.onboarding2Title, copy.onboarding2Body],
    [copy.onboarding3Title, copy.onboarding3Body],
  ]
  return (
    <div className="app" data-theme={theme}>
      <div className="topbar">
        <div>
          <h1 className="brand">{copy.appName}<small>{copy.appNameHi}</small></h1>
        </div>
        <button className="icon-btn" onClick={() => onLang(lang === 'en' ? 'hi' : 'en')}>
          {lang === 'en' ? copy.hindiName : copy.englishName}
        </button>
      </div>
      <section className="onboard">
        <p className="muted">{step + 1} / 3</p>
        <h1>{slides[step][0]}</h1>
        <p>{slides[step][1]}</p>
        <p className="disclaimer">{copy.disclaimer}</p>
        <div className="stack" style={{ marginTop: 16 }}>
          {step < 2 ? (
            <button className="btn btn-primary btn-block" onClick={() => setStep(step + 1)}>{copy.continue}</button>
          ) : (
            <button className="btn btn-primary btn-block" onClick={onDone}>{copy.start}</button>
          )}
        </div>
      </section>
    </div>
  )
}

function Home({
  copy,
  lang,
  theme,
  cases,
  onOpen,
  onAdd,
  onToggleLang,
  onToggleTheme,
  onSample,
  onClearSample,
}: {
  copy: ReturnType<typeof t>
  lang: Lang
  theme: string
  cases: RefundCase[]
  onOpen: (id: string) => void
  onAdd: () => void
  onToggleLang: () => void
  onToggleTheme: () => void
  onSample: () => void
  onClearSample: () => void
}) {
  const totals = ledgerTotals(cases)
  const now = new Date()
  const hasSample = cases.some((c) => c.sample)
  return (
    <>
      <header className="topbar">
        <div>
          <h1 className="brand">{copy.appName}<small>{copy.tagline}</small></h1>
        </div>
        <div className="icon-row">
          <button className="icon-btn" onClick={onToggleLang}>
            {lang === 'en' ? 'हिन्दी' : 'EN'}
          </button>
          <button className="icon-btn" onClick={onToggleTheme}>
            {theme === 'light' ? copy.dark : copy.light}
          </button>
        </div>
      </header>

      <section className="ledger" aria-live="polite">
        <p className="kicker">{copy.owed}</p>
        <p className={`amount ${totals.owedPaise === 0 ? 'ok' : ''}`}>{formatInr(totals.owedPaise, lang)}</p>
        <div className="split">
          <div>
            <span>{copy.recovered}</span>
            <strong>{formatInr(totals.recoveredPaise, lang)}</strong>
          </div>
          <div>
            <span>{copy.cases}</span>
            <strong>{totals.openCases}</strong>
          </div>
        </div>
        {hasSample ? <p className="muted" style={{ marginTop: 10 }}>{copy.sampleInTotals}</p> : null}
      </section>

      {cases.length === 0 ? (
        <section className="empty">
          <h2>{copy.emptyTitle}</h2>
          <p className="muted">{copy.emptyBody}</p>
          <div className="stack" style={{ marginTop: 16 }}>
            <button className="btn btn-primary btn-block" onClick={onAdd}>{copy.addCase}</button>
            <button className="btn btn-block" onClick={onSample}>{copy.trySample}</button>
          </div>
        </section>
      ) : (
        <section className="case-list">
          {hasSample ? (
            <button className="btn btn-block" onClick={onClearSample}>{copy.clearSample}</button>
          ) : null}
          {cases.map((c) => {
            const late = caseIsLate({
              promisedDate: c.promisedDate,
              complaintDate: c.complaintDate,
              complaintTime: c.complaintTime,
              stillOwed: caseOwed(c) > 0,
              acknowledged: c.timeline.some((e) => e.kind === 'acknowledged'),
              now,
            })
            const action = suggestNextAction(c, now)
            const subtitle = [c.item, c.orderId].filter(Boolean).join(' · ')
            return (
              <button key={c.id} className={`case-row ${late ? 'late' : ''}`} onClick={() => onOpen(c.id)}>
                <div>
                  <h2>{c.company} {c.sample ? <span className="badge sample">{copy.sampleBadge}</span> : null}</h2>
                  {subtitle ? <p>{subtitle}</p> : null}
                  <p className="next-line">{action.title[lang]}</p>
                </div>
                <div>
                  <div className={`owed-mini ${caseOwed(c) === 0 ? 'ok' : ''}`}>{formatInr(caseOwed(c), lang)}</div>
                  <span className={`badge ${late ? 'late' : caseOwed(c) === 0 ? 'ok' : ''}`}>
                    {late ? copy.late : statusLabel(c, copy)}
                  </span>
                </div>
                <ReturnPath copy={copy} item={c} />
              </button>
            )
          })}
        </section>
      )}
      <p className="disclaimer">{copy.disclaimer}</p>
    </>
  )
}

function ReturnPath({ copy, item }: { copy: ReturnType<typeof t>; item: RefundCase }) {
  const owed = caseOwed(item)
  const asked = Boolean(item.complaintDate || item.log.length || item.escalation !== 'support' || item.timeline.some((e) => e.kind === 'complaint' || e.kind === 'log' || e.kind === 'escalation'))
  const promised = Boolean(item.promisedDate)
  const back = owed <= 0
  const now = back ? 3 : asked ? 2 : promised ? 1 : 0
  const labels = [copy.pathSaved, copy.pathPromised, copy.pathAsked, copy.pathBack]
  const done = [true, promised, asked, back]
  return (
    <ol className="path" aria-label={copy.next}>
      {labels.map((label, index) => (
        <li key={label} className={`${done[index] ? 'done' : ''} ${index === now ? 'now' : ''}`}>{label}</li>
      ))}
    </ol>
  )
}

function statusLabel(c: RefundCase, copy: ReturnType<typeof t>) {
  if (c.status === 'recovered') return copy.recoveredStatus
  if (c.status === 'partial') return copy.partial
  if (c.status === 'closed') return copy.closed
  return copy.waiting
}

const emptyForm = {
  company: '',
  orderId: '',
  item: '',
  amount: '',
  problem: 'refund_missing' as ProblemKind,
  problemNote: '',
  orderDate: '',
  promisedDate: '',
  complaintDate: '',
  complaintTime: '',
  ticketNumber: '',
}

function AddCase({
  copy,
  lang,
  onCancel,
  onSave,
}: {
  copy: ReturnType<typeof t>
  lang: Lang
  onCancel: () => void
  onSave: (c: RefundCase) => Promise<void>
}) {
  const [form, setForm] = useState(emptyForm)
  const [notSure, setNotSure] = useState(false)
  const [more, setMore] = useState(false)
  const [shot, setShot] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [ocrBusy, setOcrBusy] = useState(false)
  const [ocrNote, setOcrNote] = useState('')
  const [ocrProgress, setOcrProgress] = useState(0)
  const [readFields, setReadFields] = useState<OcrField[]>([])
  const [error, setError] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  function set<K extends keyof typeof emptyForm>(key: K, value: (typeof emptyForm)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
    setConfirmed(false)
    setReadFields((prev) => prev.filter((field) => field !== key))
  }

  async function onFile(file: File | undefined) {
    if (!file) return
    setShot(file)
    setPreview(URL.createObjectURL(file))
    setConfirmed(false)
  }

  async function runOcr() {
    if (!shot) return
    setOcrBusy(true)
    setOcrNote('')
    setOcrProgress(0)
    try {
      const guess = await readScreenshot(shot, setOcrProgress)
      const filled: OcrField[] = []
      setForm((prev) => {
        const next = { ...prev }
        const take = (field: OcrField, value: string, display = value) => {
          if (!value || next[field]) return
          next[field] = display
          filled.push(field)
        }
        take('company', guess.company)
        take('item', guess.item)
        take('orderId', guess.orderId)
        take('amount', guess.amount)
        take('ticketNumber', guess.ticketNumber)
        if (guess.promisedDate && !next.promisedDate) {
          next.promisedDate = formatDisplayDate(guess.promisedDate)
          filled.push('promisedDate')
          setNotSure(false)
        }
        if (guess.orderDate && !next.orderDate) {
          next.orderDate = formatDisplayDate(guess.orderDate)
          filled.push('orderDate')
        }
        return next
      })
      setReadFields(filled)
      if (filled.some((field) => field !== 'company' && field !== 'amount' && field !== 'promisedDate')) setMore(true)
      setOcrNote(copy.ocrDone)
      setConfirmed(false)
      window.setTimeout(() => document.querySelector('.field.read')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50)
    } catch {
      setOcrNote(navigator.onLine ? copy.ocrFailed : copy.ocrOffline)
    } finally {
      setOcrBusy(false)
    }
  }

  async function save() {
    const paise = rupeesToPaise(form.amount)
    if (!form.company.trim()) {
      setError(copy.needCompany)
      return
    }
    if (paise === null || paise <= 0) {
      setError(copy.needAmount)
      return
    }
    const promised = notSure ? '' : parseIndianDate(form.promisedDate)
    if (!notSure && (!form.promisedDate.trim() || promised === null)) {
      setError(copy.needPromised)
      return
    }
    if (promised === null) {
      setError(copy.needDate)
      return
    }
    const orderDate = parseIndianDate(form.orderDate)
    const complaintDate = parseIndianDate(form.complaintDate)
    if (orderDate === null || complaintDate === null) {
      setError(copy.needDate)
      return
    }
    if (form.complaintTime && !isIsoTime(form.complaintTime)) {
      setError(copy.needDate)
      return
    }
    if (shot && !confirmed) {
      setError(copy.confirmFields)
      return
    }
    const now = new Date().toISOString()
    const evidence: EvidenceItem[] = shot
      ? [{
          id: uid('ev'),
          kind: 'screenshot',
          name: shot.name,
          mime: shot.type || 'image/jpeg',
          createdAt: now,
          blob: shot,
        }]
      : []
    const created: RefundCase = {
      id: uid('case'),
      company: form.company.trim(),
      orderId: form.orderId.trim(),
      item: form.item.trim(),
      promisedPaise: paise,
      problem: form.problem,
      problemNote: form.problemNote.trim(),
      orderDate,
      promisedDate: promised,
      complaintDate,
      complaintTime: form.complaintTime,
      ticketNumber: form.ticketNumber.trim(),
      receipts: [],
      evidence,
      log: [],
      timeline: [
        { id: uid('tl'), at: istDate(), kind: 'opened', detail: lang === 'hi' ? 'मामला जोड़ा गया।' : 'Case added.' },
      ],
      escalation: 'support',
      status: 'waiting',
      sample: false,
      createdAt: now,
      updatedAt: now,
    }
    await onSave(created)
  }

  const mark = (field: OcrField) => (readFields.includes(field) ? 'field read' : 'field')

  return (
    <>
      <header className="topbar">
        <button className="btn btn-ghost" onClick={onCancel}>
          <Icon name="back" />
          {copy.back}
        </button>
        <h1 className="brand" style={{ fontSize: '1.2rem' }}>{copy.addCase}</h1>
      </header>
      <form
        className="panel stack"
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
      >
        <Field className={mark('company')} label={copy.company} value={form.company} onChange={(v) => set('company', v)} />
        <Field className={mark('amount')} label={copy.amount} value={form.amount} onChange={(v) => set('amount', v)} inputMode="decimal" />
        <DateField
          className={mark('promisedDate')}
          label={copy.promisedDate}
          hint={copy.dateHint}
          value={notSure ? '' : form.promisedDate}
          disabled={notSure}
          onChange={(v) => {
            setNotSure(false)
            set('promisedDate', v)
          }}
        />
        <button
          type="button"
          className={`btn btn-block ${notSure ? 'btn-primary' : ''}`}
          onClick={() => {
            setNotSure(true)
            set('promisedDate', '')
          }}
        >
          {copy.notSure}
        </button>
        {notSure ? <p className="muted">{copy.dateNotSure}</p> : null}
        {shot ? (
          <label className="field" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} style={{ width: 22, height: 22 }} />
            <span>{copy.confirmFields}</span>
          </label>
        ) : null}

        <input ref={fileRef} className="sr-only" type="file" accept="image/*" onChange={(e) => onFile(e.target.files?.[0])} />
        <button type="button" className="shot-launch" onClick={() => fileRef.current?.click()}>
          <Icon name="camera" />
          {copy.fromShot}
        </button>
        {preview ? <img className="preview" src={preview} alt="" /> : null}
        {shot ? (
          <>
            <p className="muted">{copy.ocrNote}</p>
            <button type="button" className="btn" onClick={() => void runOcr()} disabled={ocrBusy}>
              {ocrBusy ? `${copy.reading} ${Math.round(ocrProgress * 100)}%` : copy.readOnPhone}
            </button>
            {ocrNote ? <p>{ocrNote}</p> : null}
            {readFields.length ? <p className="muted">{copy.readMark}: {readFields.map((field) => readLabel(field, copy)).join(', ')}</p> : null}
          </>
        ) : null}

        <button type="button" className="btn btn-block" onClick={() => setMore((v) => !v)}>
          {more ? copy.hideDetails : copy.moreDetails}
        </button>
        {more ? (
          <>
            <Field className={mark('orderId')} label={copy.orderId} value={form.orderId} onChange={(v) => set('orderId', v)} />
            <Field className={mark('item')} label={copy.item} value={form.item} onChange={(v) => set('item', v)} />
            <div className="field">
              <label htmlFor="problem">{copy.problem}</label>
              <select id="problem" value={form.problem} onChange={(e) => set('problem', e.target.value as ProblemKind)}>
                <option value="refund_missing">{copy.problemMissing}</option>
                <option value="refund_short">{copy.problemShort}</option>
                <option value="return_stuck">{copy.problemReturn}</option>
                <option value="cancelled_no_refund">{copy.problemCancel}</option>
                <option value="other">{copy.problemOther}</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="note">{copy.problemNote}</label>
              <textarea id="note" value={form.problemNote} onChange={(e) => set('problemNote', e.target.value)} />
            </div>
            <DateField className={mark('orderDate')} label={copy.orderDate} hint={copy.dateHint} value={form.orderDate} onChange={(v) => set('orderDate', v)} />
            <DateField label={copy.complaintDate} hint={copy.dateHint} value={form.complaintDate} onChange={(v) => set('complaintDate', v)} />
            <Field label={copy.complaintTime} value={form.complaintTime} onChange={(v) => set('complaintTime', v)} />
            <Field className={mark('ticketNumber')} label={copy.ticket} value={form.ticketNumber} onChange={(v) => set('ticketNumber', v)} />
          </>
        ) : null}

        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <button className="btn btn-primary btn-block" type="submit">{copy.save}</button>
      </form>
    </>
  )
}

function readLabel(field: OcrField, copy: ReturnType<typeof t>) {
  if (field === 'company') return copy.company
  if (field === 'item') return copy.item
  if (field === 'orderId') return copy.orderId
  if (field === 'amount') return copy.amount
  if (field === 'promisedDate') return copy.promisedDate
  if (field === 'orderDate') return copy.orderDate
  return copy.ticket
}

function Field({
  label,
  value,
  onChange,
  inputMode,
  className = 'field',
}: {
  label: string
  value: string
  onChange: (v: string) => void
  inputMode?: 'decimal'
  className?: string
}) {
  const id = label.replace(/\s+/g, '-')
  return (
    <div className={className}>
      <label htmlFor={id}>{label}</label>
      <input id={id} inputMode={inputMode} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

function DateField({
  label,
  hint,
  value,
  onChange,
  disabled,
  className = 'field',
}: {
  label: string
  hint: string
  value: string
  onChange: (v: string) => void
  disabled?: boolean
  className?: string
}) {
  const id = label.replace(/\s+/g, '-')
  return (
    <div className={className}>
      <label htmlFor={id}>{label} <span className="hint">{hint}</span></label>
      <input id={id} inputMode="numeric" placeholder="DD/MM/YYYY" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

function CaseView({
  copy,
  lang,
  item,
  onBack,
  onChange,
  onDraft,
  onDelete,
  flash,
}: {
  copy: ReturnType<typeof t>
  lang: Lang
  item: RefundCase
  onBack: () => void
  onChange: (c: RefundCase) => Promise<void>
  onDraft: (step: EscalationStep) => void
  onDelete: () => Promise<void>
  flash: (message: string) => void
}) {
  const now = new Date()
  const today = istDate(now)
  const owed = caseOwed(item)
  const action = suggestNextAction(item, now)
  const promised = item.promisedDate ? promisedDeadline(item.promisedDate, today) : null
  const ack = item.complaintDate ? acknowledgementDeadline(item.complaintDate, item.complaintTime, now) : null
  const resolution = item.complaintDate ? resolutionDeadline(item.complaintDate, today) : null
  const late = caseIsLate({
    promisedDate: item.promisedDate,
    complaintDate: item.complaintDate,
    complaintTime: item.complaintTime,
    stillOwed: owed > 0,
    acknowledged: item.timeline.some((e) => e.kind === 'acknowledged'),
    now,
  })
  const extra = extraPaise(item.promisedPaise, item.receipts)
  const [logSummary, setLogSummary] = useState('')
  const [logRef, setLogRef] = useState('')
  const [channel, setChannel] = useState<LogEntry['channel']>('call')
  const [editing, setEditing] = useState(false)
  const [pdfBusy, setPdfBusy] = useState(false)
  const [details, setDetails] = useState({
    orderId: item.orderId,
    item: item.item,
    promisedDate: item.promisedDate ? formatDisplayDate(item.promisedDate) : '',
    orderDate: item.orderDate ? formatDisplayDate(item.orderDate) : '',
    complaintDate: item.complaintDate ? formatDisplayDate(item.complaintDate) : '',
    complaintTime: item.complaintTime,
    ticketNumber: item.ticketNumber,
    problemNote: item.problemNote,
  })
  const fileRef = useRef<HTMLInputElement>(null)
  const rulesLine = amendmentInForce(today) ? copy.amendmentNow : `${copy.rulesNow} ${copy.amendmentSoon}`

  const previews = useMemo(
    () => item.evidence.map((ev) => ({ id: ev.id, url: URL.createObjectURL(ev.blob), name: ev.name, mime: ev.mime })),
    [item.evidence],
  )
  useEffect(() => () => previews.forEach((p) => URL.revokeObjectURL(p.url)), [previews])

  async function saveDetails() {
    const promisedDate = parseIndianDate(details.promisedDate)
    const orderDate = parseIndianDate(details.orderDate)
    const complaintDate = parseIndianDate(details.complaintDate)
    if (promisedDate === null || orderDate === null || complaintDate === null) {
      flash(copy.needDate)
      return
    }
    if (details.complaintTime && !isIsoTime(details.complaintTime)) {
      flash(copy.needDate)
      return
    }
    await onChange({
      ...item,
      orderId: details.orderId.trim(),
      item: details.item.trim(),
      promisedDate,
      orderDate,
      complaintDate,
      complaintTime: details.complaintTime,
      ticketNumber: details.ticketNumber.trim(),
      problemNote: details.problemNote.trim(),
    })
    setEditing(false)
    flash(copy.detailsSaved)
  }

  const promisedLate = Boolean(item.promisedDate && promised?.state === 'late' && owed > 0)
  const lateDays = promisedLate ? daysBetween(item.promisedDate, today) : 0
  const lateLabel = owed <= 0
    ? copy.recoveredStatus
    : late
      ? promisedLate
        ? lang === 'hi'
          ? `${lateDays} दिन की देरी`
          : `${copy.daysLate} ${lateDays} ${lateDays === 1 ? 'day' : 'days'}`
        : copy.late
      : promised?.state === 'due_today'
        ? copy.dueToday
        : copy.waiting
  const subtitle = [item.item, item.orderId].filter(Boolean).join(' · ')
  const draftStep = action.step === 'record' || action.step === 'done' ? item.escalation : action.step

  return (
    <>
      <header className="topbar">
        <button className="btn btn-ghost" onClick={onBack}>
          <Icon name="back" />
          {copy.back}
        </button>
        {item.sample ? <span className="badge sample">{copy.sampleBadge}</span> : null}
      </header>

      <section className="next-panel">
        <p className="kicker">{copy.next}</p>
        <h2>{action.title[lang]}</h2>
        <p>{action.detail[lang]}</p>
        {action.step !== 'done' ? (
          <button className="btn btn-primary btn-block" onClick={() => onDraft(draftStep)}>
            {copy.openDraft}
          </button>
        ) : null}
      </section>

      <section className="panel case-facts">
        <h1>{item.company}</h1>
        {subtitle ? <p className="muted">{subtitle}</p> : null}
        {item.ticketNumber ? <p className="muted">{copy.ticket}: {item.ticketNumber}</p> : null}
        {item.promisedDate ? <p className="muted">{copy.promisedDate}: {formatDisplayDate(item.promisedDate)}</p> : <p className="muted">{copy.dateNotSure}</p>}
        <ReturnPath copy={copy} item={item} />
        <div className="answers">
          <div className="answer">
            <span>{copy.owed}</span>
            <strong>{formatInr(owed, lang)}</strong>
            {extra > 0 ? <span>{copy.extraReceived.replace('{amount}', formatInr(extra, lang))}</span> : null}
          </div>
          <div className="answer">
            <span>{lang === 'hi' ? 'क्या देर हुई?' : 'Is it late?'}</span>
            <strong>{lateLabel}</strong>
          </div>
        </div>
        {ack?.dueDate ? <p className="muted">{copy.ackBy}: {formatDisplayDate(ack.dueDate)}</p> : null}
        {resolution?.dueDate ? <p className="muted">{copy.monthEnds}: {formatDisplayDate(resolution.dueDate)}</p> : null}
        {owed > 0 ? <p className="muted">{rulesLine}</p> : null}
      </section>

      <section className="panel" style={{ marginTop: 12 }}>
        <h2>{copy.editDetails}</h2>
        {editing ? (
          <div className="stack">
            <Field label={copy.orderId} value={details.orderId} onChange={(v) => setDetails({ ...details, orderId: v })} />
            <Field label={copy.item} value={details.item} onChange={(v) => setDetails({ ...details, item: v })} />
            <DateField label={copy.promisedDate} hint={copy.dateHint} value={details.promisedDate} onChange={(v) => setDetails({ ...details, promisedDate: v })} />
            <DateField label={copy.orderDate} hint={copy.dateHint} value={details.orderDate} onChange={(v) => setDetails({ ...details, orderDate: v })} />
            <DateField label={copy.complaintDate} hint={copy.dateHint} value={details.complaintDate} onChange={(v) => setDetails({ ...details, complaintDate: v })} />
            <Field label={copy.complaintTime} value={details.complaintTime} onChange={(v) => setDetails({ ...details, complaintTime: v })} />
            <Field label={copy.ticket} value={details.ticketNumber} onChange={(v) => setDetails({ ...details, ticketNumber: v })} />
            <div className="field">
              <label htmlFor="edit-note">{copy.problemNote}</label>
              <textarea id="edit-note" value={details.problemNote} onChange={(e) => setDetails({ ...details, problemNote: e.target.value })} />
            </div>
            <button className="btn btn-primary btn-block" onClick={() => void saveDetails()}>{copy.saveDetails}</button>
          </div>
        ) : (
          <button className="btn btn-block" onClick={() => setEditing(true)}>{copy.moreDetails}</button>
        )}
      </section>

      <PaymentsPanel key={item.id} copy={copy} lang={lang} item={item} today={today} onChange={onChange} flash={flash} />

      <section className="panel" style={{ marginTop: 12 }}>
        <h2>{copy.timeline}</h2>
        <ol className="timeline">
          {item.timeline.map((event) => (
            <li key={event.id}>
              <time>{formatTimelineWhen(event.at)}</time>
              {event.detail}
            </li>
          ))}
        </ol>
        {item.complaintDate && !item.timeline.some((e) => e.kind === 'acknowledged') ? (
          <button
            className="btn btn-block"
            onClick={() =>
              onChange({
                ...item,
                timeline: [...item.timeline, { id: uid('tl'), at: today, kind: 'acknowledged', detail: lang === 'hi' ? 'शिकायत मिलने की पुष्टि लिखी गई।' : 'Acknowledgement recorded.' }],
              })
            }
          >
            {copy.markAck}
          </button>
        ) : null}
      </section>

      <section className="panel" style={{ marginTop: 12 }}>
        <h2>{copy.evidence}</h2>
        <input ref={fileRef} className="sr-only" type="file" accept="image/*,.pdf" onChange={async (e) => {
          const file = e.target.files?.[0]
          if (!file) return
          const ev: EvidenceItem = {
            id: uid('ev'),
            kind: file.type.startsWith('image/') ? 'screenshot' : 'receipt',
            name: file.name,
            mime: file.type || 'application/octet-stream',
            createdAt: new Date().toISOString(),
            blob: file,
          }
          await onChange({
            ...item,
            evidence: [...item.evidence, ev],
            timeline: [
              ...item.timeline,
              {
                id: uid('tl'),
                at: today,
                kind: 'note',
                detail: lang === 'hi' ? `सबूत जोड़ा: ${file.name}` : `Evidence added: ${file.name}`,
              },
            ],
          })
        }} />
        <button className="btn btn-block" onClick={() => fileRef.current?.click()}>{copy.addEvidence}</button>
        <div className="evidence-grid" style={{ marginTop: 10 }}>
          {previews.map((p) =>
            p.mime.startsWith('image/') ? <img key={p.id} src={p.url} alt={p.name} /> : <a key={p.id} href={p.url}>{p.name}</a>,
          )}
        </div>
        <h2 style={{ marginTop: 16 }}>{copy.addLog}</h2>
        <div className="stack">
          <div className="field">
            <label htmlFor="channel">{copy.channel}</label>
            <select id="channel" value={channel} onChange={(e) => setChannel(e.target.value as LogEntry['channel'])}>
              <option value="call">{copy.call}</option>
              <option value="chat">{copy.chat}</option>
              <option value="email">{copy.email}</option>
              <option value="note">{copy.other}</option>
            </select>
          </div>
          <Field label={copy.summary} value={logSummary} onChange={setLogSummary} />
          <Field label={copy.reference} value={logRef} onChange={setLogRef} />
          <button
            className="btn btn-block"
            onClick={async () => {
              if (!logSummary.trim()) return
              const entry: LogEntry = {
                id: uid('log'),
                at: new Date().toISOString(),
                channel,
                summary: logSummary.trim(),
                reference: logRef.trim(),
              }
              await onChange({
                ...item,
                ticketNumber: item.ticketNumber || logRef.trim(),
                log: [...item.log, entry],
                timeline: [...item.timeline, {
                  id: uid('tl'),
                  at: istDate(),
                  kind: 'log',
                  detail: `${copy[channel]}: ${entry.summary}${entry.reference ? ` (${entry.reference})` : ''}`,
                }],
              })
              setLogSummary('')
              setLogRef('')
            }}
          >
            {copy.addLog}
          </button>
        </div>
        {item.log.map((entry) => (
          <p key={entry.id} className="muted">{copy[entry.channel]}: {entry.summary} {entry.reference}</p>
        ))}
      </section>

      <section className="panel" style={{ marginTop: 12 }}>
        <h2>{copy.escalate}</h2>
        <div className="steps">
          {STEPS.map((step) => (
            <div key={step} className={`step ${item.escalation === step ? 'current' : ''}`}>
              <span>{copy[step]}</span>
              <button className="btn" onClick={() => onDraft(step)}>{copy.draft}</button>
            </div>
          ))}
        </div>
        <p className="muted" style={{ marginTop: 10 }}>{copy.findGrievanceBody}</p>
        <p className="muted">{copy.nchHours}</p>
        <p className="muted">{copy.failedPay}</p>
        <label className="field" style={{ marginTop: 10 }}>
          <span>{copy.next}</span>
          <select
            aria-label={copy.escalate}
            value={item.escalation}
            onChange={(e) => {
              const step = e.target.value as EscalationStep
              void onChange({
                ...item,
                escalation: step,
                timeline: [...item.timeline, { id: uid('tl'), at: today, kind: 'escalation', detail: copy[step] }],
              })
            }}
          >
            {STEPS.map((step) => (
              <option key={step} value={step}>{copy[step]}</option>
            ))}
          </select>
        </label>
      </section>

      <section className="panel stack" style={{ marginTop: 12 }}>
        <button className="btn btn-block" onClick={() => downloadText(caseCalendar(item), `${item.orderId || 'case'}.ics`, 'text/calendar')}>
          {copy.calendar}
        </button>
        <button
          className="btn btn-block"
          disabled={pdfBusy}
          onClick={async () => {
            setPdfBusy(true)
            try {
              const blob = await casePdf(item, lang)
              downloadBlob(blob, `${item.orderId || 'case'}.pdf`)
            } catch {
              flash(copy.pdfFailed)
            } finally {
              setPdfBusy(false)
            }
          }}
        >
          {pdfBusy ? copy.makingPdf : copy.printPdf}
        </button>
        <button className="btn btn-block" onClick={() => downloadText(caseShareText(item, lang), `${item.orderId || 'case'}.txt`, 'text/plain')}>
          {copy.shareFile}
        </button>
        <button className="btn btn-block" onClick={() => onChange({ ...item, status: 'closed' })}>{copy.closeCase}</button>
        <button className="btn btn-danger btn-block" onClick={() => void onDelete()}>{copy.deleteCase}</button>
      </section>
      <p className="disclaimer">{copy.disclaimer}</p>
    </>
  )
}

function PaymentsPanel({
  copy,
  lang,
  item,
  today,
  onChange,
  flash,
}: {
  copy: ReturnType<typeof t>
  lang: Lang
  item: RefundCase
  today: string
  onChange: (c: RefundCase) => Promise<void>
  flash: (message: string) => void
}) {
  const [pay, setPay] = useState('')
  const [payDate, setPayDate] = useState(formatDisplayDate(today))
  const [payError, setPayError] = useState('')
  const [editingId, setEditingId] = useState('')
  const [removingId, setRemovingId] = useState('')
  const [overpay, setOverpay] = useState(0)
  const saving = useRef(false)
  const formRef = useRef<HTMLFormElement>(null)
  const extra = extraPaise(item.promisedPaise, item.receipts)
  const money = (paise: number) => formatInr(paise, lang)

  function clearWarnings() {
    setPayError('')
    setOverpay(0)
  }

  function focusAmount() {
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ block: 'center' })
      formRef.current?.querySelector('input')?.focus({ preventScroll: true })
    }, 0)
  }

  function resetForm(date = payDate) {
    setPay('')
    setPayDate(date)
    setEditingId('')
    clearWarnings()
  }

  function startEdit(receipt: RefundReceipt) {
    setRemovingId('')
    setEditingId(receipt.id)
    setPay(paiseToInput(receipt.amountPaise))
    setPayDate(formatDisplayDate(receipt.date))
    clearWarnings()
    focusAmount()
  }

  async function commit(next: RefundCase, after: () => void, message?: string) {
    if (saving.current) return
    saving.current = true
    try {
      await onChange(next)
      after()
      if (message) flash(message)
    } finally {
      saving.current = false
    }
  }

  async function save(confirmed: boolean) {
    const paise = rupeesToPaise(pay)
    const date = parseIndianDate(payDate)
    if (paise === null || paise <= 0) {
      setPayError(copy.needPayment)
      return
    }
    if (!date) {
      setPayError(copy.needPaymentDate)
      return
    }
    setPayError('')
    const over = overpaymentFor(item, paise, editingId || undefined)
    if (over > 0 && !confirmed) {
      setOverpay(over)
      return
    }
    if (editingId) {
      await commit(editReceipt(item, editingId, paise, date, lang), () => resetForm(formatDisplayDate(today)), copy.paymentUpdated)
    } else {
      await commit(addReceipt(item, paise, date, lang), () => resetForm())
    }
  }

  async function remove(id: string) {
    await commit(
      removeReceipt(item, id),
      () => {
        setRemovingId('')
        if (editingId === id) resetForm(formatDisplayDate(today))
        else clearWarnings()
      },
      copy.paymentRemoved,
    )
  }

  return (
    <section className="panel payments" style={{ marginTop: 12 }}>
      <h2>{copy.recordRefund}</h2>
      <p className="muted">
        {copy.recovered}: {money(caseRecovered(item))}
        {extra > 0 ? <span className="extra-note"> · {copy.extraReceived.replace('{amount}', money(extra))}</span> : null}
      </p>
      {item.receipts.length ? (
        <ul className="payment-list">
          {item.receipts.map((receipt) => {
            const amount = money(receipt.amountPaise)
            const date = formatDisplayDate(receipt.date)
            return (
              <li key={receipt.id} className={editingId === receipt.id ? 'editing' : ''}>
                <div className="payment-row">
                  <div className="payment-info">
                    <strong>{amount}</strong>
                    <time dateTime={receipt.date}>{date}</time>
                  </div>
                  {removingId === receipt.id ? null : (
                    <div className="payment-actions">
                      <button type="button" className="btn" aria-label={`${copy.editPayment} ${amount}, ${date}`} onClick={() => startEdit(receipt)}>
                        {copy.editPayment}
                      </button>
                      <button type="button" className="btn btn-danger" aria-label={`${copy.removePayment} ${amount}, ${date}`} onClick={() => setRemovingId(receipt.id)}>
                        {copy.removePayment}
                      </button>
                    </div>
                  )}
                </div>
                {removingId === receipt.id ? (
                  <div className="payment-confirm">
                    <p role="alert">{copy.confirmRemovePayment.replace('{amount}', amount).replace('{date}', date)}</p>
                    <div className="payment-actions">
                      <button type="button" className="btn btn-danger" onClick={() => void remove(receipt.id)}>{copy.yesRemove}</button>
                      <button type="button" className="btn" autoFocus onClick={() => setRemovingId('')}>{copy.cancel}</button>
                    </div>
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      ) : null}
      <form
        ref={formRef}
        className={`stack ${editingId ? 'payment-editing' : ''}`}
        onSubmit={(e) => {
          e.preventDefault()
          if (!overpay) void save(false)
        }}
      >
        {editingId ? <p className="payment-mode">{copy.editingPayment}</p> : null}
        <Field label={copy.amountReceived} value={pay} onChange={(v) => { setPay(v); clearWarnings() }} inputMode="decimal" />
        <DateField label={copy.dateReceived} hint={copy.dateHint} value={payDate} onChange={(v) => { setPayDate(v); clearWarnings() }} />
        {payError ? <p className="form-error" role="alert">{payError}</p> : null}
        {overpay > 0 ? (
          <div className="payment-confirm overpay">
            <p role="alert">{copy.overpayWarn.replace('{amount}', money(overpay))}</p>
            <div className="stack">
              <button type="button" className="btn btn-primary btn-block" autoFocus onClick={() => { setOverpay(0); focusAmount() }}>{copy.overpayFix}</button>
              <button type="button" className="btn btn-block" onClick={() => void save(true)}>{copy.overpaySave}</button>
            </div>
          </div>
        ) : (
          <button type="submit" className={`btn btn-block ${editingId ? 'btn-primary' : ''}`}>
            {editingId ? copy.savePayment : copy.recordRefund}
          </button>
        )}
        {editingId ? (
          <button type="button" className="btn btn-block" onClick={() => resetForm(formatDisplayDate(today))}>{copy.cancel}</button>
        ) : null}
      </form>
    </section>
  )
}

function DraftView({
  copy,
  lang,
  item,
  step,
  onBack,
  onChange,
  onCopied,
}: {
  copy: ReturnType<typeof t>
  lang: Lang
  item: RefundCase
  step: EscalationStep
  onBack: () => void
  onChange: (c: RefundCase) => Promise<void>
  onCopied: () => void
}) {
  const gaps = draftGaps(item)
  const [filling, setFilling] = useState(gaps.length > 0)
  const [gapForm, setGapForm] = useState({
    orderId: item.orderId,
    item: item.item,
    promisedDate: item.promisedDate ? formatDisplayDate(item.promisedDate) : '',
  })
  const initial = generateDraft(item, step, lang)
  const [subject, setSubject] = useState(initial.subject)
  const [body, setBody] = useState(initial.body)
  const placeholders = draftPlaceholders(`${subject}\n${body}`)

  useEffect(() => {
    const next = generateDraft(item, step, lang)
    setSubject(next.subject)
    setBody(next.body)
  }, [item, step, lang])

  async function saveGaps() {
    const promisedDate = parseIndianDate(gapForm.promisedDate)
    if (promisedDate === null) return
    await onChange({
      ...item,
      orderId: gapForm.orderId.trim(),
      item: gapForm.item.trim(),
      promisedDate,
    })
    setFilling(false)
  }

  return (
    <>
      <header className="topbar">
        <button className="btn btn-ghost" onClick={onBack}>
          <Icon name="back" />
          {copy.back}
        </button>
        <h1 className="brand" style={{ fontSize: '1.15rem' }}>{copy[step]}</h1>
      </header>
      {filling ? (
        <section className="panel stack">
          <p>{copy.missingForDraft}</p>
          {gaps.includes('orderId') ? <Field label={copy.orderId} value={gapForm.orderId} onChange={(v) => setGapForm({ ...gapForm, orderId: v })} /> : null}
          {gaps.includes('item') ? <Field label={copy.item} value={gapForm.item} onChange={(v) => setGapForm({ ...gapForm, item: v })} /> : null}
          {gaps.includes('promisedDate') ? <DateField label={copy.promisedDate} hint={copy.dateHint} value={gapForm.promisedDate} onChange={(v) => setGapForm({ ...gapForm, promisedDate: v })} /> : null}
          <button className="btn btn-primary btn-block" onClick={() => void saveGaps()}>{copy.saveDetails}</button>
          <button className="btn btn-block" onClick={() => setFilling(false)}>{copy.continueDraft}</button>
        </section>
      ) : (
        <section className="panel stack">
          <p className="muted">{copy.disclaimer}</p>
          {gaps.length ? <p className="warn">{copy.missingForDraft}</p> : null}
          {placeholders.length ? <p className="warn">{copy.placeholderBanner}</p> : null}
          <div className="field">
            <label htmlFor="subject">{lang === 'hi' ? 'विषय' : 'Subject'}</label>
            <input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="body">{copy.draft}</label>
            <textarea id="body" className="draft" value={body} onChange={(e) => setBody(e.target.value)} />
          </div>
          <button
            className="btn btn-primary btn-block"
            onClick={async () => {
              if (draftPlaceholders(`${subject}\n${body}`).length && !window.confirm(copy.placeholderWarn)) return
              await navigator.clipboard.writeText(`${subject}\n\n${body}`)
              onCopied()
            }}
          >
            {copy.copy}
          </button>
        </section>
      )}
    </>
  )
}

function SettingsView({
  copy,
  settings,
  cases,
  onChange,
  onRestore,
  onWipe,
  onSources,
}: {
  copy: ReturnType<typeof t>
  settings: AppSettings
  cases: RefundCase[]
  onChange: (s: AppSettings) => Promise<void>
  onRestore: (cases: RefundCase[], settings: AppSettings) => Promise<void>
  onWipe: () => Promise<void>
  onSources: () => void
}) {
  const [message, setMessage] = useState('')
  return (
    <>
      <h1 className="brand">{copy.settings}</h1>
      <section className="panel stack">
        <button className="btn btn-block" onClick={() => onChange({ ...settings, lang: settings.lang === 'en' ? 'hi' : 'en' })}>
          {copy.language}: {settings.lang === 'en' ? copy.englishName : copy.hindiName}
        </button>
        <button className="btn btn-block" onClick={() => onChange({ ...settings, theme: settings.theme === 'light' ? 'dark' : 'light' })}>
          {copy.theme}: {settings.theme === 'light' ? copy.light : copy.dark}
        </button>
        <p className="muted">{copy.reminderHonest}</p>
        <button
          className="btn btn-block"
          onClick={async () => {
            if (!('Notification' in window)) {
              setMessage(copy.reminderHonest)
              return
            }
            const perm = await Notification.requestPermission()
            await onChange({ ...settings, remindersEnabled: perm === 'granted' })
            setMessage(perm === 'granted' ? copy.permissionGranted : copy.permissionDenied)
          }}
        >
          {copy.enableReminders}
        </button>
        {settings.remindersEnabled ? <p className="muted">{copy.permissionGranted}</p> : null}
        <button
          className="btn btn-block"
          onClick={async () => {
            const backup = await buildBackup(cases, settings)
            downloadText(JSON.stringify(backup), 'wapas-hisab-backup.json', 'application/json')
          }}
        >
          {copy.backup}
        </button>
        <label className="btn btn-block">
          {copy.restore}
          <input
            className="sr-only"
            type="file"
            accept="application/json"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              try {
                const restored = await restoreBackup(await file.text())
                await onRestore(restored.cases, restored.settings)
              } catch (err) {
                setMessage(err instanceof Error ? err.message : copy.errorTitle)
              }
            }}
          />
        </label>
        <button className="btn btn-block" onClick={onSources}>{copy.sources}</button>
        <p className="muted">{copy.installHint}</p>
        <p className="muted">{copy.offlineReady}</p>
        <p className="muted">{copy.privacy}</p>
        <button
          className="btn btn-danger btn-block"
          onClick={() => {
            if (window.confirm(copy.confirmDelete)) void onWipe()
          }}
        >
          {copy.deleteAll}
        </button>
        {message ? <p role="status">{message}</p> : null}
      </section>
      <p className="disclaimer">{copy.disclaimer}</p>
    </>
  )
}

function SourcesView({ copy, lang, onBack }: { copy: ReturnType<typeof t>; lang: Lang; onBack: () => void }) {
  return (
    <>
      <button className="btn btn-ghost" onClick={onBack}>
        <Icon name="back" />
        {copy.back}
      </button>
      <h1 className="brand">{copy.sources}</h1>
      <p>{copy.sourcesIntro}</p>
      <div className="stack">
        {SOURCES.map((source) => (
          <article key={source.id} className="panel">
            <h2 style={{ fontSize: '1rem' }}>{lang === 'hi' ? source.titleHi : source.title}</h2>
            <p className="muted">{lang === 'hi' ? source.usedForHi : source.usedFor}</p>
            <p><a className="source-link" href={source.url} target="_blank" rel="noreferrer">{source.url}</a></p>
            <p className="muted">{formatDisplayDate(source.checkedOn)}</p>
          </article>
        ))}
      </div>
      <section className="panel" style={{ marginTop: 12 }}>
        <h2>{copy.leftOut}</h2>
        {UNVERIFIED_LEFT_OUT.map((line) => <p key={line.en}>{lang === 'hi' ? line.hi : line.en}</p>)}
      </section>
      <p className="disclaimer">{copy.disclaimer}</p>
    </>
  )
}
