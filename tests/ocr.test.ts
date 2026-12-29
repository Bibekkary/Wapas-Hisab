import { describe, expect, it } from 'vitest'
import { guessFields } from '../src/ocr'

describe('screenshot field guesses', () => {
  it('reads labelled English fields and ignores a second unrelated amount', () => {
    const guess = guessFields([
      'Nadi Mart',
      'Order ID: ND-10482',
      'Item: Steel bottle',
      'Item price: Rs 899.00',
      'Delivery: Rs 40.00',
      'Refund amount: Rs 899.00',
      'Promised refund date: 20/12/2026',
      'Order date: 02/12/2026',
      'Ticket: TKT-19',
    ].join('\n'))
    expect(guess.company).toBe('Nadi Mart')
    expect(guess.orderId).toBe('ND-10482')
    expect(guess.item).toBe('Steel bottle')
    expect(guess.amount).toBe('899.00')
    expect(guess.promisedDate).toBe('2026-12-20')
    expect(guess.orderDate).toBe('2026-12-02')
    expect(guess.ticketNumber).toBe('TKT-19')
  })

  it('leaves the amount blank when several amounts have no refund label', () => {
    const guess = guessFields('Item price Rs 499\nDelivery Rs 40\nTotal Rs 539')
    expect(guess.amount).toBe('')
    expect(guess.item).toBe('')
  })

  it('leaves an order id blank when the letter prefix was read as 00', () => {
    const guess = guessFields('ऑर्डर संख्या: 00-2201\nरिफंड राशि: ₹1,299')
    expect(guess.orderId).toBe('')
    expect(guess.amount).toBe('1299')
  })

  it('reads Hindi labels', () => {
    const guess = guessFields('कंपनी: कोरा किचन\nऑर्डर संख्या: KK-2201\nवस्तु: मिक्सर जार\nरिफंड राशि: ₹1,299\nवादा तारीख: 18/11/2026')
    expect(guess.company).toContain('कोरा')
    expect(guess.orderId).toBe('KK-2201')
    expect(guess.item).toContain('मिक्सर')
    expect(guess.amount).toBe('1299')
    expect(guess.promisedDate).toBe('2026-11-18')
  })
})
