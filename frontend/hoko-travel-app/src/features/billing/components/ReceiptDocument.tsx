import { amountInWords } from '@/features/billing/data/amount-words'
import { formatDateIN, formatPaiseWhole } from '@/lib/format'
import type { ReceiptDetail } from '@/features/billing/types/payment'
import { Stamp } from './InvoiceDocument'
import { Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function ReceiptDocument({ receipt, onPrint, onVoid }: { receipt: ReceiptDetail; onPrint?: () => void; onVoid?: () => void }) {
  const { business, invoice } = receipt
  return (
    <article aria-label="Receipt document" className="print-area relative rounded-2xl border border-[#d9ded6] bg-white p-5 text-[#182420] shadow-sm sm:p-8">
      {receipt.voidedAt && <Stamp kind="voided" />}

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#d9ded6] pb-5">
        <div className="min-w-0 flex-1">
          {business.logo ? (
            <div className="mb-3 flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-[#d9ded6] bg-white">
              <img src={business.logo} alt={`${business.name} logo`} className="h-full w-full object-contain p-1" />
            </div>
          ) : (
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold text-white" style={{ backgroundColor: 'var(--document-primary)' }}>{business.name.slice(0, 1).toUpperCase()}</div>
          )}
          <h2 className="font-display text-[22px] font-bold tracking-tight">{business.name}</h2>
          {business.address && <p className="mt-1 max-w-sm text-[12px] leading-5 text-[#5b6760]">{business.address}</p>}
          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-[12px] text-[#5b6760]">
            {business.gstin && <span>GSTIN <span className="font-mono text-[#182420]">{business.gstin}</span></span>}
            {business.phone && <span>{business.phone}</span>}
            {business.email && <span>{business.email}</span>}
          </div>
        </div>
        <div className="ml-auto text-right">
          <p className="font-display text-[28px] font-bold uppercase tracking-[0.02em] text-[var(--document-primary)]">Payment Receipt</p>
          <div className="mt-3 space-y-1 text-[12px] text-[#5b6760]">
            <p><span className="text-[#7a8480]">Receipt No.</span> <span className="font-mono font-semibold text-[#182420]">{receipt.receiptNumber}</span></p>
            <p><span className="text-[#7a8480]">Date</span> <span className="font-mono text-[#182420]">{formatDateIN(receipt.paymentDate)}</span></p>
          </div>
          {onPrint && <div className="no-print mt-3 flex justify-end gap-2"><Button type="button" variant="outline" size="sm" className="rounded-xl border-[#c8d2c4] bg-transparent text-[#182420] hover:bg-black/5" onClick={onPrint}><Printer aria-hidden="true" />Print</Button>{onVoid && <Button type="button" variant="outline" size="sm" className="rounded-xl border-destructive/30 bg-transparent text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={onVoid}>Void payment</Button>}</div>}
        </div>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7a8480]">Received from</p>
          <p className="mt-1.5 font-semibold text-[#182420]">{invoice.client.name}</p>
          {invoice.client.address && <p className="mt-0.5 text-[12px] leading-5 text-[#5b6760]">{invoice.client.address}</p>}
          {invoice.client.gstin && <p className="mt-1 text-[12px] text-[#5b6760]">GSTIN <span className="font-mono text-[#182420]">{invoice.client.gstin}</span></p>}
          {invoice.client.phone && <p className="text-[12px] text-[#5b6760]">{invoice.client.phone}</p>}
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7a8480]">Against</p>
          <p className="mt-1.5 font-medium text-[#182420]">Invoice <span className="font-mono">{invoice.number}</span></p>
          <p className="text-[12px] text-[#5b6760]">{invoice.booking.title}{invoice.booking.destination ? ` · ${invoice.booking.destination}` : ''}</p>
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-[#d9ded6] bg-[#f6f8f5] px-5 py-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7a8480]">Amount received</p>
        <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#182420]">{formatPaiseWhole(receipt.amount)}</p>
        <p className="mt-2 text-[13px] italic text-[#5b6760]">Rupees {amountInWords(receipt.amount)} Only</p>
      </div>

      <dl className="mt-5 grid gap-4 border-t border-[#d9ded6] pt-4 text-[13px] sm:grid-cols-3">
        <div><dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#7a8480]">Payment mode</dt><dd className="mt-1 font-medium text-[#182420]">{receipt.mode}</dd></div>
        <div><dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#7a8480]">Reference</dt><dd className="mt-1 font-mono text-[#182420]">{receipt.reference || '—'}</dd></div>
        <div><dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#7a8480]">Invoice total</dt><dd className="mt-1 font-mono text-[#182420]">{formatPaiseWhole(invoice.total)}</dd></div>
      </dl>

      {receipt.note && <p className="mt-4 text-[12px] text-[#5b6760]"><span className="font-semibold text-[#7a8480]">Note: </span>{receipt.note}</p>}
      <p className="mt-6 border-t border-[#e6e9e3] pt-3 text-center text-[11px] text-[#8a9490]">This is a computer-generated receipt.</p>
    </article>
  )
}
