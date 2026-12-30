import { describe, expect, it } from 'vitest'
import {
  acknowledgementDeadline,
  amendmentInForce,
  promisedDeadline,
  resolutionDeadline,
} from '../src/domain/deadlines'
import { addCalendarMonths, istDate, istWallToUtc } from '../src/domain/dates'

describe('calendar month ends', () => {
  it('clamps 31 January to 28 February in a non-leap year', () => {
    expect(addCalendarMonths('2027-01-31', 1)).toBe('2027-02-28')
    expect(resolutionDeadline('2027-01-31', '2027-02-28').state).toBe('due_today')
    expect(resolutionDeadline('2027-01-31', '2027-03-01').state).toBe('late')
  })

  it('clamps 31 January to 29 February in a leap year', () => {
    expect(addCalendarMonths('2028-01-31', 1)).toBe('2028-02-29')
    expect(resolutionDeadline('2028-01-31', '2028-02-29').state).toBe('due_today')
    expect(resolutionDeadline('2028-01-31', '2028-03-01').state).toBe('late')
  })

  it('clamps 31 March to 30 April', () => {
    expect(addCalendarMonths('2026-03-31', 1)).toBe('2026-04-30')
  })

  it('keeps the same day when the next month has that day', () => {
    expect(addCalendarMonths('2026-12-15', 1)).toBe('2027-01-15')
  })
})

describe('Indian time', () => {
  it('reads the India calendar date across the UTC midnight boundary', () => {
    // 2026-12-29 20:00 UTC is 2026-12-30 01:30 IST
    expect(istDate(new Date('2026-12-29T20:00:00.000Z'))).toBe('2026-12-30')
    // 2026-12-29 18:00 UTC is 2026-12-29 23:30 IST
    expect(istDate(new Date('2026-12-29T18:00:00.000Z'))).toBe('2026-12-29')
  })

  it('treats a promised date as late only on the next India day', () => {
    expect(promisedDeadline('2026-12-29', '2026-12-29').state).toBe('due_today')
    expect(promisedDeadline('2026-12-29', '2026-12-30').state).toBe('late')
  })

  it('counts 48 hours from an IST complaint time', () => {
    const start = istWallToUtc('2026-12-10', '15:00')
    expect(start.toISOString()).toBe('2026-12-10T09:30:00.000Z')
    const due = new Date(start.getTime() + 48 * 60 * 60 * 1000)
    expect(acknowledgementDeadline('2026-12-10', '15:00', new Date(due.getTime() - 1000)).state).not.toBe('late')
    expect(acknowledgementDeadline('2026-12-10', '15:00', due).state).not.toBe('late')
    expect(acknowledgementDeadline('2026-12-10', '15:00', new Date(due.getTime() + 1000)).state).toBe('late')
  })

  it('does not mark a date-only complaint late until after the second following India day', () => {
    const stillSafe = new Date('2026-12-12T18:00:00.000Z') // 23:30 IST on 12 Dec
    const nextMorning = new Date('2026-12-12T19:00:00.000Z') // 00:30 IST on 13 Dec
    expect(acknowledgementDeadline('2026-12-10', '', stillSafe).state).toBe('due_today')
    expect(acknowledgementDeadline('2026-12-10', '', nextMorning).state).toBe('late')
    expect(acknowledgementDeadline('2026-12-10', '', stillSafe).dateOnlyFallback).toBe(true)
  })
})

describe('2027 amendment date', () => {
  it('is not in force on 31 December 2026 and is in force on 1 January 2027', () => {
    expect(amendmentInForce('2026-12-31')).toBe(false)
    expect(amendmentInForce('2027-01-01')).toBe(true)
  })
})
