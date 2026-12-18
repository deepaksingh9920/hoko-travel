import { amountInWords } from '@/features/billing/data/amount-words'
import { paymentStatusLabel } from '@/features/billing/data/format-status'
import { formatDateIN, formatPaiseWhole, INDIAN_STATES } from '@/lib/format'
import type { BusinessDetails } from '@/lib/types/business'
import type { Invoice } from '@/features/billing/types/invoice'
import { cn } from '@/lib/utils'
import { Link } from 'react-router-dom'
import { Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'

function stateLabel(code: string | null): string {
  if (!code) return '—'
  const found = INDIAN_STATES.find((s) => s.code === code)
  return found ? `${found.name} (${found.code})` : code
}

export function Stamp({ kind }: { kind: 'paid' | 'partial' | 'cancelled' | 'voided' }) {
  const tone = kind === 'paid' ? 'border-[var(--success)] text-[var(--success)]' : kind === 'partial' ? 'border-[#b7791f] text-[#b7791f]' : 'border-destructive text-destructive'
  const label = kind === 'paid' ? 'Paid' : kind === 'partial' ? 'Partial' : kind === 'voided' ? 'Voided' : 'Cancelled'
  return <span aria-hidden="true" className={cn('absolute right-8 top-44 rotate-[-10deg] rounded-md border-[3px] px-4 py-1 font-display text-xl font-extrabold uppercase tracking-[0.18em] opacity-80', tone)}>{label}</span>
}

interface Props { invoice: Invoice; business: BusinessDetails; preview?: boolean; onPrint?: () => void; onShare?: () => void }

export function InvoiceDocument({ invoice, business, preview = false, onPrint, onShare }: Props) {
  const isProforma = invoice.docType === 'PROFORMA'
  const lines = invoice.lines ?? []
  const cancelled = !!invoice.cancelledAt
  const isPaid = !cancelled && !isProforma && invoice.paymentStatus === 'PAID'
  const isPartial = !cancelled && !isProforma && !isPaid && (invoice.paymentStatus === 'PARTIAL' || invoice.paymentStatus === 'OVERDUE_PARTIAL')
  const blue = '#1e40af'
  const totalRow = (label: string, paise: number, bold = false, red = false) =>
    paise !== 0 ? (
      <div className={cn('flex items-baseline justify-between gap-6 py-1', bold && 'border-t border-[#d9ded6] pt-2 text-[15px] font-bold')}>
        <span className={bold ? 'text-[#182420]' : 'text-[#5b6760]'}>{label}</span>
        <span className={cn('font-mono tabular-nums', red && 'text-[#b42318]')}>{formatPaiseWhole(paise)}</span>
      </div>
    ) : null

  return (
    <article aria-label="Invoice document" className={cn('print-area relative bg-white text-[#182420] shadow-sm', preview ? 'rounded-2xl border border-[#d9ded6] p-4 sm:p-6' : 'rounded-2xl border border-[#d9ded6] p-5 sm:p-8')}>
      {cancelled ? <Stamp kind="cancelled" /> : isPaid ? <Stamp kind="paid" /> : isPartial ? <Stamp kind="partial" /> : null}

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#d9ded6] pb-5">
        <div className="min-w-0">
          {business.logo ? <img src={business.logo} alt={business.name} className="mb-3 h-12 w-auto object-contain" /> : <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl text-sm font-bold text-white" style={{ backgroundColor: blue }}>{business.name.slice(0, 2).toUpperCase()}</div>}
          <h2 className="font-display text-[22px] font-bold tracking-tight text-[#182420]">{business.name}</h2>
          {business.address && <p className="mt-1 max-w-sm text-[12px] leading-5 text-[#5b6760]">{business.address}</p>}
          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-[12px] text-[#5b6760]">
            {business.gstin && <span>GSTIN <span className="font-mono text-[#182420]">{business.gstin}</span></span>}
            {business.phone && <span>{business.phone}</span>}
            {business.email && <span>{business.email}</span>}
          </div>
        </div>
        <div className="ml-auto text-right">
          <p className="font-display text-[28px] font-bold uppercase tracking-[0.02em]" style={{ color: blue }}>{isProforma ? 'Proforma Invoice' : 'Tax Invoice'}</p>
          {isProforma ? (
            <p className="mt-1 inline-block rounded-md bg-[#fff7d6] px-2.5 py-1 text-[11px] font-semibold text-[#7a5b00]">This is not a tax invoice</p>
          ) : (
            <p className={cn('mt-1 inline-block rounded-md px-2.5 py-1 text-[11px] font-semibold',
              cancelled ? 'bg-[#fde8e8] text-[#b42318]' : isPaid ? 'bg-[#e7f5ec] text-[#1f7a45]' : 'bg-[#fff7d6] text-[#7a5b00]')}>
              {cancelled ? 'Cancelled' : paymentStatusLabel(invoice.paymentStatus)}
            </p>
          )}
          <div className="mt-3 space-y-1 text-[12px] text-[#5b6760]">
            <p><span className="text-[#7a8480]">{isProforma ? 'Proforma No.' : 'Invoice No.'}</span>{' '}{preview ? <Link to={`/invoices/${invoice.id}`} className="font-mono font-semibold text-[#182420] underline-offset-4 hover:underline">{invoice.number}</Link> : <span className="font-mono font-semibold text-[#182420]">{invoice.number}</span>}</p>
            {invoice.proformaNumber && !isProforma && <p><span className="text-[#7a8480]">Proforma Ref.</span> <span className="font-mono text-[#182420]">{invoice.proformaNumber}</span></p>}
            <p><span className="text-[#7a8480]">Date</span> <span className="font-mono text-[#182420]">{formatDateIN(invoice.invoiceDate)}</span></p>
            <p><span className="text-[#7a8480]">Due date</span> <span className="font-mono text-[#182420]">{formatDateIN(invoice.dueDate)}</span></p>
            <p><span className="text-[#7a8480]">Place of supply</span> <span className="text-[#182420]">{stateLabel(invoice.placeOfSupply)}</span></p>
          </div>
          {preview && onPrint && <div className="no-print mt-3 flex justify-end gap-2"><Button type="button" variant="outline" size="sm" className="rounded-xl border-[#c8d2c4] bg-transparent text-[#182420] hover:bg-black/5" onClick={onPrint}><Printer aria-hidden="true" />Print</Button><Button type="button" variant="outline" size="sm" className="rounded-xl border-[#c8d2c4] bg-transparent text-[#182420] hover:bg-black/5" onClick={onShare}>Share</Button></div>}
        </div>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7a8480]">Bill to</p>
          <p className="mt-1.5 font-semibold text-[#182420]">{invoice.client?.name ?? 'Client'}</p>
          {invoice.client?.address && <p className="mt-0.5 text-[12px] leading-5 text-[#5b6760]">{invoice.client.address}</p>}
          {invoice.client?.gstin && <p className="mt-1 text-[12px] text-[#5b6760]">GSTIN <span className="font-mono text-[#182420]">{invoice.client.gstin}</span></p>}
          {invoice.client?.stateCode && <p className="text-[12px] text-[#5b6760]">State: {stateLabel(invoice.client.stateCode)}</p>}
          {invoice.client?.phone && <p className="text-[12px] text-[#5b6760]">{invoice.client.phone}</p>}
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7a8480]">Booking</p>
          <p className="mt-1.5 font-medium text-[#182420]">{invoice.booking?.title ?? '—'}</p>
          {invoice.booking?.destination && <p className="text-[12px] text-[#5b6760]">{invoice.booking.destination}</p>}
          {invoice.booking?.travelStart && <p className="text-[12px] text-[#5b6760]">Travel date: <span className="font-mono">{formatDateIN(invoice.booking.travelStart)}</span></p>}
        </div>
      </div>

      <div className="mt-6 overflow-x-auto" tabIndex={0} role="region" aria-label="Invoice lines">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-y border-[#d9ded6] bg-[#f6f8f5] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5b6760]">
              <th scope="col" className="py-2.5 pl-3 pr-3">Description</th>
              <th scope="col" className="hidden py-2.5 pr-3 sm:table-cell">HSN/SAC</th>
              <th scope="col" className="py-2.5 pr-3 text-right">Qty</th>
              <th scope="col" className="py-2.5 pr-3 text-right">Rate</th>
              <th scope="col" className="py-2.5 pr-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line, idx) => (
              <tr key={line.id} className={cn('border-b border-[#e6e9e3] align-top last:border-b-0', idx % 2 === 1 && 'bg-[#fbfcfa]')}>
                <td className="py-3 pl-3 pr-3">
                  <span className="font-medium text-[#182420]">{line.description}</span>
                  {line.discount > 0 && <span className="mt-0.5 block text-[11px] text-[#7a8480]">Discount −{formatPaiseWhole(line.discount)}</span>}
                  {line.gstTreatment === 'PASS_THROUGH' && <span className="mt-0.5 block text-[11px] text-[#7a8480]">Pass-through (no GST)</span>}
                </td>
                <td className="hidden py-3 pr-3 font-mono text-[12px] text-[#5b6760] sm:table-cell">{line.hsnSac ?? '—'}</td>
                <td className="py-3 pr-3 text-right font-mono tabular-nums">{line.quantity}</td>
                <td className="py-3 pr-3 text-right font-mono tabular-nums">{formatPaiseWhole(line.rate)}</td>
                <td className="py-3 pr-3 text-right font-mono font-semibold tabular-nums">{formatPaiseWhole(line.quantity * line.rate - line.discount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-5 flex flex-col gap-5 border-b border-[#d9ded6] pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-sm">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7a8480]">Amount in words</p>
          <p className="mt-1.5 text-[13px] italic leading-5 text-[#5b6760]">Rupees {amountInWords(invoice.total)} Only</p>
          {(business.bankName || business.upiId) && (
            <div className="mt-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7a8480]">Payment details</p>
              <div className="mt-1.5 space-y-0.5 text-[12px] text-[#5b6760]">
                {business.bankName && <p>Bank: <span className="text-[#182420]">{business.bankName}</span></p>}
                {business.bankAccountNo && <p>Account: <span className="font-mono text-[#182420]">{business.bankAccountNo}</span></p>}
                {business.bankIfsc && <p>IFSC: <span className="font-mono text-[#182420]">{business.bankIfsc}</span></p>}
                {business.upiId && <p>UPI: <span className="font-mono text-[#182420]">{business.upiId}</span></p>}
              </div>
            </div>
          )}
        </div>
        <div className="w-full max-w-[280px] text-[13px] sm:ml-auto">
          {totalRow('Subtotal', invoice.subtotal)}
          {invoice.discountTotal > 0 && <div className="flex items-baseline justify-between gap-6 py-1"><span className="text-[#5b6760]">Discount</span><span className="font-mono tabular-nums">−{formatPaiseWhole(invoice.discountTotal)}</span></div>}
          {totalRow('Pass-through charges', invoice.passThroughTotal)}
          {totalRow('CGST', invoice.cgst)}
          {totalRow('SGST', invoice.sgst)}
          {totalRow('IGST', invoice.igst)}
          {totalRow('TCS', invoice.tcs)}
          {invoice.roundOff !== 0 && totalRow('Round off', invoice.roundOff)}
          <div className="mt-1 flex items-baseline justify-between gap-6 border-t border-[#182420]/20 pt-2 text-[16px] font-bold">
            <span>Total</span><span className="font-mono tabular-nums">{formatPaiseWhole(invoice.total)}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between gap-3 px-1">
          <p className="text-[13px] text-[#5b6760]">Total paid</p>
          <p className="font-mono text-[13px] font-semibold text-[#182420]">{formatPaiseWhole(invoice.paidAmount)}</p>
        </div>
        {invoice.outstandingAmount > 0 && (
          <div className={cn('flex items-center justify-between gap-3 rounded-lg px-4 py-3', !isProforma ? 'border border-[#f0e2a0] bg-[#fff8db]' : 'border border-[#e6e9e3] bg-[#fafaf8]')}>
            <p className="text-[13px] font-semibold text-[#182420]">Balance due</p>
            <p className="font-mono text-[13px] font-bold text-[#b42318]">{formatPaiseWhole(invoice.outstandingAmount)}</p>
          </div>
        )}
      </div>

      {invoice.paymentSchedules && invoice.paymentSchedules.length > 0 && (
        <div className="mt-5 rounded-xl border border-[#e6e9e3] bg-[#fbfcfa] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7a8480]">Payment schedule</p>
          <ul className="mt-2 divide-y divide-[#e6e9e3] text-[13px]">
            {invoice.paymentSchedules.map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-2">
                <span className="flex-1 font-medium text-[#182420]">{s.label}</span>
                <span className="font-mono text-[12px] text-[#5b6760]">{formatDateIN(s.dueDate)}</span>
                <span className="font-mono font-semibold text-[#182420]">{formatPaiseWhole(s.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {(invoice.notes || business.terms) && (
        <div className="mt-5 grid gap-4 border-t border-[#d9ded6] pt-4 text-[12px] text-[#5b6760] sm:grid-cols-2">
          {invoice.notes && <div><p className="mb-1 font-semibold uppercase tracking-[0.1em] text-[#7a8480]">Notes</p><p className="whitespace-pre-line leading-5">{invoice.notes}</p></div>}
          {business.terms && <div><p className="mb-1 font-semibold uppercase tracking-[0.1em] text-[#7a8480]">Terms & conditions</p><p className="whitespace-pre-line leading-5">{business.terms}</p></div>}
        </div>
      )}

      <p className="mt-6 border-t border-[#e6e9e3] pt-3 text-center text-[11px] text-[#8a9490]">This is a computer-generated document{isProforma ? ' and does not constitute a tax invoice.' : '.'}</p>
    </article>
  )
}
