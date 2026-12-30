import { describe, expect, it } from 'vitest'
import { formatDisplayDate, formatTimelineWhen, parseIndianDate } from '../src/domain/dates'

describe('Indian dates', () => {
  it('shows day/month/year', () => {
    expect(formatDisplayDate('2026-12-09')).toBe('09/12/2026')
    expect(formatTimelineWhen('2026-01-31')).toBe('31/01/2026')
  })

  it('parses Indian dates and rejects impossible days', () => {
    expect(parseIndianDate('09/12/2026')).toBe('2026-12-09')
    expect(parseIndianDate('2026-12-09')).toBe('2026-12-09')
    expect(parseIndianDate('')).toBe('')
    expect(parseIndianDate('31/02/2026')).toBeNull()
    expect(parseIndianDate('12/31/2026')).toBeNull()
  })
})
