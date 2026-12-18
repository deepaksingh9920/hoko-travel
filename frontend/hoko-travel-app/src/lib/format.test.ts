import { describe, expect, it } from 'vitest'
import {
  formatDate,
  formatDateIN,
  formatIndianCount,
  parseDateIN,
  formatPaise,
  formatPaiseWhole,
  maskPassport,
  parseRupeesToPaise,
  paiseToRupeeInput,
  toDateInputValue,
} from './format'

describe('formatPaise', () => {
  it('formats paise as INR with Indian grouping', () => {
    expect(formatPaise(150050)).toBe('₹1,500.50')
    expect(formatPaise(0)).toBe('₹0.00')
    expect(formatPaise(10000000)).toBe('₹1,00,000.00')
  })
})

describe('formatPaiseWhole', () => {
  it('formats whole rupees with Indian grouping and no decimals', () => {
    expect(formatPaiseWhole(48230000)).toBe('₹4,82,300')
    expect(formatPaiseWhole(150050)).toBe('₹1,501')
    expect(formatPaiseWhole(0)).toBe('₹0')
  })
})

describe('parseRupeesToPaise', () => {
  it('parses rupee strings strictly to paise', () => {
    expect(parseRupeesToPaise('1500.50')).toBe(150050)
    expect(parseRupeesToPaise('100')).toBe(10000)
    expect(parseRupeesToPaise('100.5')).toBe(10050)
    expect(parseRupeesToPaise('')).toBe(0)
  })

  it('rejects grouped, negative and over-precise input', () => {
    expect(parseRupeesToPaise('1,500.50')).toBeNaN()
    expect(parseRupeesToPaise('-5')).toBeNaN()
    expect(parseRupeesToPaise('10.999')).toBeNaN()
    expect(parseRupeesToPaise('abc')).toBeNaN()
  })

  it('round-trips with paiseToRupeeInput', () => {
    expect(paiseToRupeeInput(150050)).toBe('1500.50')
    expect(parseRupeesToPaise(paiseToRupeeInput(99999))).toBe(99999)
  })
})

describe('toDateInputValue', () => {
  it('preserves calendar dates without timezone shifting', () => {
    expect(toDateInputValue('1990-01-01')).toBe('1990-01-01')
    // Midnight IST is still the previous day in UTC — must not drift to 2025-12-31.
    expect(toDateInputValue('2026-01-01T00:30:00+05:30')).toBe('2026-01-01')
  })

  it('returns empty string for missing or invalid dates', () => {
    expect(toDateInputValue(null)).toBe('')
    expect(toDateInputValue(undefined)).toBe('')
    expect(toDateInputValue('garbage')).toBe('')
  })
})

describe('formatDate', () => {
  it('renders an em dash for missing dates and echoes invalid input', () => {
    expect(formatDate(null)).toBe('—')
    expect(formatDate('not-a-date')).toBe('not-a-date')
  })
})

describe('DD/MM/YYYY dates', () => {
  it('formats ISO to DD/MM/YYYY and parses back day-first', () => {
    expect(formatDateIN('2026-12-14')).toBe('14/12/2026')
    expect(formatDateIN('')).toBe('')
    expect(parseDateIN('14/12/2026')).toBe('2026-12-14')
    expect(parseDateIN('14122026')).toBe('2026-12-14')
  })

  it('rejects impossible and incomplete dates', () => {
    expect(parseDateIN('31/02/2026')).toBeNull()
    expect(parseDateIN('29/02/2026')).toBeNull()
    expect(parseDateIN('29/02/2024')).toBe('2024-02-29')
    expect(parseDateIN('14/12/26')).toBeNull()
  })
})

describe('formatIndianCount', () => {
  it('uses Indian digit grouping', () => {
    expect(formatIndianCount(1234567)).toBe('12,34,567')
  })
})

describe('maskPassport', () => {
  it('shows only the last 4 characters', () => {
    expect(maskPassport('A1234567')).toBe('••••4567')
    expect(maskPassport('AB')).toBe('••••')
    expect(maskPassport(null)).toBe('—')
  })
})
