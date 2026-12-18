const ONES = [
  'Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
]

const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

function twoDigitWords(n: number): string {
  if (n < 20) return ONES[n]
  const tens = Math.floor(n / 10)
  const rest = n % 10
  return rest ? `${TENS[tens]}-${ONES[rest]}` : TENS[tens]
}

function threeDigitWords(n: number): string {
  const hundreds = Math.floor(n / 100)
  const rest = n % 100
  const head = hundreds ? `${ONES[hundreds]} Hundred` : ''
  const tail = rest ? twoDigitWords(rest) : ''
  return [head, tail].filter(Boolean).join(' ')
}

/** Indian-system words (thousand / lakh / crore) for a whole-rupee amount. */
function rupeesWords(n: number): string {
  if (n === 0) return 'Zero'
  if (n >= 10_000_000) {
    const crores = Math.floor(n / 10_000_000)
    const rest = n % 10_000_000
    return `${rupeesWords(crores)} Crore${rest ? ` ${rupeesWords(rest)}` : ''}`
  }
  const parts: string[] = []
  const lakh = Math.floor(n / 100_000)
  const thousand = Math.floor((n % 100_000) / 1_000)
  const rest = n % 1_000
  if (lakh) parts.push(`${twoDigitWords(lakh)} Lakh`)
  if (thousand) parts.push(`${twoDigitWords(thousand)} Thousand`)
  if (rest) parts.push(threeDigitWords(rest))
  return parts.join(' ')
}

/** Amount in words for an integer-paise figure, e.g. "One Lakh ... and Fifty Paise". */
export function amountInWords(paise: number): string {
  const sign = paise < 0 ? 'Minus ' : ''
  const abs = Math.abs(Math.trunc(paise))
  const rupees = Math.floor(abs / 100)
  const remainderPaise = abs % 100
  const words = rupeesWords(rupees)
  return `${sign}${words}${remainderPaise ? ` and ${twoDigitWords(remainderPaise)} Paise` : ''}`
}
