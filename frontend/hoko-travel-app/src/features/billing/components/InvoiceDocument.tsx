import { paymentStatusLabel } from '@/features/billing/data/format-status'
import { formatDateIN, formatPaise, INDIAN_STATES } from '@/lib/format'
import type { BusinessDetails } from '@/lib/types/business'
import type { Invoice } from '@/features/billing/types/invoice'
import { cn } from '@/lib/utils'
import { Link } from 'react-router-dom'
import { Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { InvoiceDocumentFooter } from './InvoiceDocumentFooter'

function stateLabel(code: string | null): string {
  if (!code) return '—'
  const found = INDIAN_STATES.find((state) => state.code === code)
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
  const hasBalanceDue = !isProforma && !cancelled && invoice.outstandingAmount > 0
  const docTitle = isProforma ? 'Proforma Invoice' : 'Tax Invoice'

  return (
    <article aria-label="Invoice document" className={cn('print-area relative bg-white text-[#182420] shadow-sm', preview ? 'rounded-2xl border border-[#d9ded6] p-4 sm:p-6' : 'rounded-2xl border border-[#d9ded6] p-5 sm:p-8')}>
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#d9ded6] pb-5">
        <div className="min-w-0 flex-1">
          {business.logo ? (
            <div className="mb-3 flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-[#d9ded6] bg-white">
              <img src={business.logo} alt={`${business.name} logo`} className="h-full w-full object-contain p-1" />
            </div>
          ) : (
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold text-white" style={{ backgroundColor: 'var(--document-primary)' }}>{business.name.slice(0, 1).toUpperCase()}</div>
          )}
          <h2 className="font-display text-[22px] font-bold tracking-tight text-[#182420]">{business.name}</h2>
          {business.address && <p className="mt-1 max-w-sm text-[12px] leading-5 text-[#5b6760]">{business.address}</p>}
          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-[12px] text-[#5b6760]">
            {business.phone && <span>{business.phone}</span>}{business.email && <span>{business.email}</span>}
            {business.gstin && <span>GSTIN <span className="font-mono text-[#182420]">{business.gstin}</span> · {stateLabel(business.stateCode)}</span>}
          </div>
        </div>
        <div className="ml-auto min-w-56 text-right">
          <h1 className="font-display text-[26px] font-bold uppercase tracking-[0.02em] text-[var(--document-primary)]">{docTitle}</h1>
          <p className={cn('mt-1 inline-block rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide', isProforma ? 'bg-[#fff4cb] text-[#8a4b08]' : cancelled ? 'bg-[#fde8e8] text-[#b42318]' : isPaid ? 'bg-[#e7f5ec] text-[#1f7a45]' : isPartial ? 'bg-[#fff4cb] text-[#8a4b08]' : 'bg-[#edf0f7] text-[#42526b]')}>
            {isProforma ? 'Not a tax invoice' : cancelled ? 'Cancelled' : paymentStatusLabel(invoice.paymentStatus)}
          </p>
          <dl className="mt-3 space-y-1 text-[12px]">
            <div className="flex justify-end gap-3"><dt className="text-[#68736e]">{isProforma ? 'Proforma no.' : 'Invoice no.'}</dt><dd className="font-mono font-semibold text-[#182420]">{preview ? <Link to={`/invoices/${invoice.id}`} className="underline-offset-4 hover:underline">{invoice.number}</Link> : invoice.number}</dd></div>
            {invoice.proformaNumber && !isProforma && <div className="flex justify-end gap-3"><dt className="text-[#68736e]">Against proforma</dt><dd className="font-mono text-[#182420]">{invoice.proformaNumber}</dd></div>}
            <div className="flex justify-end gap-3"><dt className="text-[#68736e]">Date</dt><dd className="font-mono text-[#182420]">{formatDateIN(invoice.invoiceDate)}</dd></div>
            <div className="flex justify-end gap-3"><dt className="text-[#68736e]">{isProforma ? 'Valid until' : hasBalanceDue ? 'Balance due by' : 'Due date'}</dt><dd className="font-mono text-[#182420]">{formatDateIN(invoice.dueDate)}</dd></div>
          </dl>
          {preview && onPrint && <div className="no-print mt-3 flex justify-end gap-2"><Button type="button" variant="outline" size="sm" className="rounded-xl border-[#c8d2c4] bg-transparent text-[#182420] hover:bg-black/5" onClick={onPrint}><Printer aria-hidden="true" />Print</Button><Button type="button" variant="outline" size="sm" className="rounded-xl border-[#c8d2c4] bg-transparent text-[#182420] hover:bg-black/5" onClick={onShare}>Share</Button></div>}
        </div>
      </header>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <section className="rounded-xl border border-[#d9ded6] p-3.5">
          <h2 className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#68736e]">Bill to</h2>
          <p className="mt-1.5 font-semibold text-[#182420]">{invoice.client?.name ?? 'Client'}</p>
          {invoice.client?.address && <p className="text-[12px] leading-[1.45] text-[#5b6760]">{invoice.client.address}</p>}
          {invoice.client?.gstin && <p className="text-[12px] text-[#5b6760]">GSTIN <span className="font-mono text-[#182420]">{invoice.client.gstin}</span></p>}
          {invoice.client?.phone && <p className="text-[12px] text-[#5b6760]">{invoice.client.phone}</p>}
        </section>
        <section className="rounded-xl border border-[#d9ded6] p-3.5">
          <h2 className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#68736e]">Trip</h2>
          <p className="mt-1.5 font-semibold text-[#182420]">{invoice.booking?.title ?? '—'}</p>
          {invoice.booking?.destination && <p className="text-[12px] text-[#5b6760]">{invoice.booking.destination}</p>}
          {invoice.booking?.travelStart && <p className="text-[12px] text-[#5b6760]">Travel dates: <span className="font-mono">{formatDateIN(invoice.booking.travelStart)}{invoice.booking.travelEnd ? ` – ${formatDateIN(invoice.booking.travelEnd)}` : ''}</span></p>}
          <p className="text-[12px] text-[#5b6760]">Place of supply: {stateLabel(invoice.placeOfSupply)}</p>
        </section>
      </div>

      <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Invoice lines">
        <table className="w-full min-w-[560px] text-left text-[12px]">
          <thead><tr className="bg-[#f1f3f5] text-[10px] font-bold uppercase tracking-[0.07em] text-[#526071]">
            <th scope="col" className="w-9 rounded-l-lg py-2.5 pl-3 pr-2">#</th><th scope="col" className="py-2.5 pr-3">Particulars</th><th scope="col" className="py-2.5 pr-3">Details</th><th scope="col" className="py-2.5 pr-3 text-right">GST</th><th scope="col" className="rounded-r-lg py-2.5 pl-2 pr-3 text-right">Amount (₹)</th>
          </tr></thead>
          <tbody>{lines.map((line, idx) => <tr key={line.id} className="border-b border-[#e6e9e3] align-top last:border-b-0">
            <td className="py-2.5 pl-3 pr-2 text-[#5b6760]">{idx + 1}</td>
            <td className="py-2.5 pr-3"><span className="font-semibold text-[#182420]">{line.description}</span>{line.discount > 0 && <span className="mt-0.5 block text-[11px] text-[#68736e]">Discount −{formatPaise(line.discount)}</span>}</td>
            <td className="py-2.5 pr-3 text-[#5b6760]">{line.gstTreatment === 'PASS_THROUGH' ? 'Pass-through · no GST' : line.hsnSac ? `HSN/SAC ${line.hsnSac}` : '—'}</td>
            <td className="py-2.5 pr-3 text-right whitespace-nowrap">{line.gstTreatment === 'PASS_THROUGH' ? 'No GST' : `${line.gstRate / 100}%`}</td>
            <td className="py-2.5 pl-2 pr-3 text-right font-mono font-semibold tabular-nums text-[#182420]">{formatPaise(line.quantity * line.rate - line.discount)}</td>
          </tr>)}</tbody>
        </table>
      </div>

      <InvoiceDocumentFooter invoice={invoice} business={business} isProforma={isProforma} hasBalanceDue={hasBalanceDue} />
      <p className="mt-4 border-t border-[#e6e9e3] pt-2.5 text-center text-[10px] text-[#68736e]">This is a computer-generated document{isProforma ? ' and does not constitute a tax invoice.' : '.'}</p>
    </article>
  )
}
