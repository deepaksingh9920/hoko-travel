import { describe, expect, it } from 'vitest'
import { amountInWords } from './amount-words'

describe('amountInWords', () => {
  it('formats the v7 document amount', () => {
    expect(amountInWords(14825000)).toBe(
      'One Lakh Forty-Eight Thousand Two Hundred Fifty',
    )
  })

  it('formats lakh and crore boundaries', () => {
    expect(amountInWords(10000000)).toBe('One Lakh') // ₹1,00,000
    expect(amountInWords(1000000000)).toBe('One Crore') // ₹1,00,00,000
    expect(amountInWords(100000)).toBe('One Thousand') // ₹1,000
  })

  it('includes the paise remainder', () => {
    expect(amountInWords(123456789)).toBe(
      'Twelve Lakh Thirty-Four Thousand Five Hundred Sixty-Seven and Eighty-Nine Paise',
    )
  })

  it('formats zero and small amounts', () => {
    expect(amountInWords(0)).toBe('Zero')
    expect(amountInWords(50000)).toBe('Five Hundred')
    expect(amountInWords(5050)).toBe('Fifty and Fifty Paise')
  })
})
