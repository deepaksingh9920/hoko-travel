const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const indianNumberFormatter = new Intl.NumberFormat('en-IN');

export function formatPaise(paise: number): string {
  return inrFormatter.format(paise / 100);
}

/** Whole-rupee INR for KPI displays (rounds paise, no decimals). */
export function formatPaiseWhole(paise: number): string {
  return `₹${indianNumberFormatter.format(Math.round(paise / 100))}`;
}

export function formatIndianCount(value: number): string {
  return indianNumberFormatter.format(value);
}

export function parseRupeesToPaise(input: string): number {
  const cleaned = input.trim();
  if (!cleaned) {
    return 0;
  }
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) {
    return NaN;
  }
  const rupees = Number(match[1]);
  const paisePart = (match[2] ?? '').padEnd(2, '0');
  return rupees * 100 + Number(paisePart);
}

export function paiseToRupeeInput(paise: number): string {
  return (paise / 100).toFixed(2);
}
