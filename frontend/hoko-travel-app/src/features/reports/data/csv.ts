const FORMULA_TRIGGER = /^[=+\-@\t\r]/
const PLAIN_NUMBER = /^-?\d+(\.\d+)?$/

/** RFC-4180-style CSV: quotes cells containing commas, quotes, or newlines; neutralizes formula triggers. */
export function toCsv(rows: string[][]): string {
  if (rows.length === 0) return ''
  const escape = (cell: string) => {
    const safe = FORMULA_TRIGGER.test(cell) && !PLAIN_NUMBER.test(cell) ? `'${cell}` : cell
    return /[",\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
  }
  return `${rows.map((row) => row.map(escape).join(',')).join('\n')}\n`
}

/** Triggers a browser download of generated CSV content. */
export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  try {
    anchor.click()
  } catch {
    // Some environments (jsdom) throw on anchor navigation — download is best-effort there.
  }
  URL.revokeObjectURL(url)
}
