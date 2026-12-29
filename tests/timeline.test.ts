import { describe, expect, it } from 'vitest'
import { timelineDetailFor } from '../src/domain/timelineText'

describe('timeline export language', () => {
  it('translates recognised app lines and leaves user text alone', () => {
    expect(timelineDetailFor('Case added.', 'hi')).toBe('मामला जोड़ा गया।')
    expect(timelineDetailFor('Evidence added: bill.png', 'hi')).toBe('सबूत जोड़ा: bill.png')
    expect(timelineDetailFor('Money received: ₹400', 'hi')).toBe('राशि मिली: ₹400')
    expect(timelineDetailFor('Acknowledgement recorded.', 'hi')).toBe('शिकायत मिलने की पुष्टि लिखी गई।')
    expect(timelineDetailFor('पावती दर्ज की गई।', 'en')).toBe('Acknowledgement recorded.')
    expect(timelineDetailFor('chat: Support said wait', 'hi')).toBe('चैट: Support said wait')
    expect(timelineDetailFor('Chat: Support said wait', 'hi')).toBe('चैट: Support said wait')
    expect(timelineDetailFor('Company support', 'hi')).toBe('कंपनी सहायता')
    expect(timelineDetailFor('Partial refund recorded (sample).', 'hi')).toBe('कुछ रिफंड लिखा गया (नमूना)।')
    expect(timelineDetailFor('Called the shop myself', 'hi')).toBe('Called the shop myself')
    expect(timelineDetailFor('मामला जोड़ा गया।', 'en')).toBe('Case added.')
  })
})
