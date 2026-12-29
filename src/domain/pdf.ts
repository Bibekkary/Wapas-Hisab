import { PDFDocument } from 'pdf-lib'
import { formatDisplayDate, formatTimelineWhen } from './dates'
import { formatInr } from './money'
import { timelineDetailFor } from './timelineText'
import { caseOwed, caseRecovered } from './totals'
import type { Lang, RefundCase } from './types'

const PAGE_W = 794
const PAGE_H = 1123
const MARGIN = 56
const FOOTER = 72
const INK = '#1c2430'
const MUTED = '#5c6570'
const LINE = '#d5dbe3'
const PAPER = '#f7f5f1'
const BLUE = '#1e4d78'

export async function casePdf(c: RefundCase, lang: Lang): Promise<Blob> {
  await document.fonts.load('20px "Noto Sans"')
  await document.fonts.load('20px "Noto Sans Devanagari"')
  await document.fonts.load('700 28px "Noto Serif"')
  await document.fonts.load('700 28px "Noto Serif Devanagari"')

  const hi = lang === 'hi'
  const pages: HTMLCanvasElement[] = []
  let canvas = newPage()
  let ctx = canvas.getContext('2d')!
  let y = MARGIN

  const ensure = (need: number) => {
    if (y + need <= PAGE_H - FOOTER) return
    pages.push(canvas)
    canvas = newPage()
    ctx = canvas.getContext('2d')!
    y = MARGIN
    drawContinuation(ctx, hi)
    y = MARGIN + 28
  }

  drawHeader(ctx, hi)
  y = 118

  const facts = ([
    [hi ? 'कंपनी' : 'Company', c.company],
    [hi ? 'ऑर्डर' : 'Order', c.orderId],
    [hi ? 'सामान' : 'Item', c.item],
    [hi ? 'वादा' : 'Promised', formatInr(c.promisedPaise, lang)],
    [hi ? 'मिला' : 'Received', formatInr(caseRecovered(c), lang)],
    [hi ? 'बाकी' : 'Still owed', formatInr(caseOwed(c), lang)],
    [hi ? 'वादा तारीख' : 'Promised date', c.promisedDate ? formatDisplayDate(c.promisedDate) : ''],
    [hi ? 'टिकट' : 'Ticket', c.ticketNumber],
  ] as Array<[string, string]>).filter((row) => row[1].trim())

  for (const [label, value] of facts) {
    ctx.font = '20px "Noto Sans", "Noto Sans Devanagari", sans-serif'
    const wrapped = wrap(ctx, value, PAGE_W - MARGIN * 2 - 168)
    ensure(Math.max(34, wrapped.length * 28 + 8))
    ctx.fillStyle = MUTED
    ctx.font = '16px "Noto Sans", "Noto Sans Devanagari", sans-serif'
    ctx.fillText(label, MARGIN, y)
    ctx.fillStyle = INK
    ctx.font = '20px "Noto Sans", "Noto Sans Devanagari", sans-serif'
    wrapped.forEach((part, index) => {
      ctx.fillText(part, MARGIN + 168, y + index * 28)
    })
    y += Math.max(34, wrapped.length * 28 + 8)
  }

  y += 10
  ensure(48)
  drawSection(ctx, hi ? 'अब तक क्या हुआ' : 'Timeline', y)
  y += 36

  for (const event of c.timeline) {
    const detail = timelineDetailFor(event.detail, lang)
    ctx.font = '20px "Noto Sans", "Noto Sans Devanagari", sans-serif'
    const wrapped = wrap(ctx, detail, PAGE_W - MARGIN * 2 - 28)
    const block = 26 + wrapped.length * 28 + 12
    ensure(block)
    ctx.fillStyle = BLUE
    ctx.beginPath()
    ctx.arc(MARGIN + 6, y - 6, 4, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = MUTED
    ctx.font = '15px "Noto Sans", "Noto Sans Devanagari", sans-serif'
    ctx.fillText(formatTimelineWhen(event.at), MARGIN + 22, y)
    y += 26
    ctx.fillStyle = INK
    ctx.font = '20px "Noto Sans", "Noto Sans Devanagari", sans-serif'
    for (const part of wrapped) {
      ctx.fillText(part, MARGIN + 22, y)
      y += 28
    }
    y += 12
  }

  const images = c.evidence.filter((item) => item.mime.startsWith('image/'))
  const loaded = []
  for (const evidence of images) loaded.push(await loadImage(evidence.blob))
  if (loaded.length) {
    y += 8
    const first = loaded[0]
    const firstScale = Math.min(1, (PAGE_W - MARGIN * 2) / first.width, 560 / first.height)
    ensure(48 + first.height * firstScale + 36)
    drawSection(ctx, hi ? 'सबूत' : 'Evidence', y)
    y += 36
  }

  for (const [index, image] of loaded.entries()) {
    const maxW = PAGE_W - MARGIN * 2
    const maxH = 560
    const scale = Math.min(1, maxW / image.width, maxH / image.height)
    const w = image.width * scale
    const h = image.height * scale
    ensure(h + 36)
    ctx.fillStyle = MUTED
    ctx.font = '15px "Noto Sans", "Noto Sans Devanagari", sans-serif'
    ctx.fillText(`${hi ? 'सबूत' : 'Evidence'} ${index + 1}`, MARGIN, y)
    y += 14
    ctx.drawImage(image, MARGIN, y, w, h)
    y += h + 22
  }

  pages.push(canvas)

  const disclaimer = hi
    ? 'यह सामान्य जानकारी है, कानूनी सलाह नहीं।'
    : 'General information, not legal advice.'
  pages.forEach((pageCanvas, index) => {
    const pageCtx = pageCanvas.getContext('2d')!
    pageCtx.strokeStyle = LINE
    pageCtx.beginPath()
    pageCtx.moveTo(MARGIN, PAGE_H - 52)
    pageCtx.lineTo(PAGE_W - MARGIN, PAGE_H - 52)
    pageCtx.stroke()
    pageCtx.fillStyle = MUTED
    pageCtx.font = '14px "Noto Sans", "Noto Sans Devanagari", sans-serif'
    pageCtx.fillText(disclaimer, MARGIN, PAGE_H - 28)
    const label = `${index + 1} / ${pages.length}`
    pageCtx.fillText(label, PAGE_W - MARGIN - pageCtx.measureText(label).width, PAGE_H - 28)
  })

  const pdf = await PDFDocument.create()
  for (const pageCanvas of pages) {
    const jpg = await canvasJpeg(pageCanvas)
    const embedded = await pdf.embedJpg(jpg)
    const page = pdf.addPage([595, 842])
    page.drawImage(embedded, { x: 0, y: 0, width: 595, height: 842 })
  }
  const bytes = await pdf.save()
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  return new Blob([copy], { type: 'application/pdf' })
}

function drawHeader(ctx: CanvasRenderingContext2D, hi: boolean) {
  ctx.fillStyle = BLUE
  ctx.fillRect(0, 0, PAGE_W, 86)
  ctx.fillStyle = '#f7f5f1'
  ctx.font = '700 28px "Noto Serif", "Noto Serif Devanagari", serif'
  ctx.fillText(hi ? 'वापस हिसाब' : 'Wapas Hisab', MARGIN, 40)
  ctx.font = '16px "Noto Sans", "Noto Sans Devanagari", sans-serif'
  ctx.fillText(hi ? 'मामले का विवरण' : 'Case record', MARGIN, 66)
}

function drawContinuation(ctx: CanvasRenderingContext2D, hi: boolean) {
  ctx.fillStyle = BLUE
  ctx.font = '700 16px "Noto Serif", "Noto Serif Devanagari", serif'
  ctx.fillText(hi ? 'वापस हिसाब' : 'Wapas Hisab', MARGIN, MARGIN)
}

function drawSection(ctx: CanvasRenderingContext2D, title: string, y: number) {
  ctx.fillStyle = INK
  ctx.font = '700 22px "Noto Serif", "Noto Serif Devanagari", serif'
  ctx.fillText(title, MARGIN, y)
  ctx.strokeStyle = LINE
  ctx.beginPath()
  ctx.moveTo(MARGIN, y + 10)
  ctx.lineTo(PAGE_W - MARGIN, y + 10)
  ctx.stroke()
}

function newPage(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = PAGE_W
  canvas.height = PAGE_H
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, PAGE_W, PAGE_H)
  return canvas
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  if (!text) return ['']
  const words = text.split(' ')
  const lines: string[] = []
  let current = ''
  const pushWord = (word: string) => {
    if (ctx.measureText(word).width <= width) {
      const next = current ? `${current} ${word}` : word
      if (ctx.measureText(next).width <= width) current = next
      else {
        if (current) lines.push(current)
        current = word
      }
      return
    }
    if (current) {
      lines.push(current)
      current = ''
    }
    let chunk = ''
    for (const char of word) {
      const next = chunk + char
      if (ctx.measureText(next).width <= width) chunk = next
      else {
        if (chunk) lines.push(chunk)
        chunk = char
      }
    }
    current = chunk
  }
  for (const word of words) pushWord(word)
  if (current) lines.push(current)
  return lines
}

function loadImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not read an evidence image.'))
    }
    image.src = url
  })
}

function canvasJpeg(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(async (blob) => {
      if (!blob) {
        reject(new Error('Could not make the PDF page.'))
        return
      }
      resolve(new Uint8Array(await blob.arrayBuffer()))
    }, 'image/jpeg', 0.92)
  })
}
