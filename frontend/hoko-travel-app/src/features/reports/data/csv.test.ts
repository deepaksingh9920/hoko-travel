import { describe, expect, it } from 'vitest'
import { toCsv } from './csv'

describe('toCsv', () => {
  it('joins rows with commas and a trailing newline', () => {
    expect(toCsv([['a', 'b'], ['1', '2']])).toBe('a,b\n1,2\n')
  })

  it('quotes cells containing commas, quotes, or newlines', () => {
    expect(toCsv([['a,b', 'He said "hi"'], ['line1\nline2', 'plain']])).toBe(
      '"a,b","He said ""hi"""\n"line1\nline2",plain\n',
    )
  })

  it('returns empty string for no rows', () => {
    expect(toCsv([])).toBe('')
  })

  it('neutralizes spreadsheet formula cells', () => {
    expect(toCsv([['=SUM(A1:A2)', '+cmd', '-1+1', '@foo', 'plain']])).toBe(
      "'=SUM(A1:A2),'+cmd,'-1+1,'@foo,plain\n",
    )
  })

  it('keeps numeric values (including negative) as numbers', () => {
    expect(toCsv([['-123.45', '0', '42']])).toBe('-123.45,0,42\n')
  })
})
