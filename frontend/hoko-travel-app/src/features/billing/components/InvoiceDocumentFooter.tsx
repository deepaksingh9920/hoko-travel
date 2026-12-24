import { amountInWords } from '@/features/billing/data/amount-words'
import { formatDateIN, formatPaise } from '@/lib/format'
import type { BusinessDetails } from '@/lib/types/business'
import type { Invoice } from '@/features/billing/types/invoice'

interface Props { invoice: Invoice; business: BusinessDetails; isProforma: boolean }
type FooterProps = Props & { hasBalanceDue: boolean }

function TaxRow({ label, value }: { label: string; value: number }) {
  if (!value) return null
  return <div className="flex items-baseline justify-between gap-4 py-1 text-[12px]"><span className="text-[#526071]">{label}</span><span className="font-mono tabular-nums">{formatPaise(value)}</span></div>
}

function PaymentInfo({ invoice, business }: Props) {
  return (
    <section className="min-w-0 rounded-xl border border-[#d9ded6] p-3.5">
      <h2 className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#68736e]">How to pay</h2>
      {business.upiId && <p className="mt-1.5 text-[12px]"><span className="font-semibold">UPI</span> {business.upiId}</p>}
      {business.bankName && <p className="mt-0.5 text-[12px] text-[#5b6760]">{business.bankName}</p>}
      {business.bankAccountNo && <p className="text-[12px] text-[#5b6760]">A/c {business.bankAccountNo}</p>}
      {business.bankIfsc && <p className="text-[12px] text-[#5b6760]">IFSC {business.bankIfsc}</p>}
      {business.qrCodeUrl && (
        <img
          src={business.qrCodeUrl}
          alt={`${business.name} QR code`}
          className="mt-2 size-24 rounded-lg border border-[#e1e5e8] bg-white object-contain p-1"
        />
      )}
      <p className="mt-1.5 break-words text-[11px] leading-4 text-[#5b6760]">Quote {invoice.number} as the payment reference.</p>
    </section>
  )
}

function PaymentHistory({ invoice, isProforma, hasBalanceDue }: FooterProps) {
  const payments = (invoice.payments ?? []).filter((payment) => !payment.voidedAt)
  const schedules = invoice.paymentSchedules ?? []
  if (isProforma && schedules.length > 0) return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-[#d9ded6]">
      <h2 className="bg-[#f1f3f5] px-3 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#526071]">Payment schedule</h2>
      {schedules.map((schedule) => <div key={schedule.id} className="flex items-center gap-2 border-t border-[#e6e9e3] px-3 py-2 text-[12px]">
        <span className="min-w-0 flex-1 font-semibold">{schedule.label}</span><span className="font-mono text-[11px] text-[#5b6760]">{formatDateIN(schedule.dueDate)}</span><span className="font-mono font-semibold">{formatPaise(schedule.amount)}</span>
      </div>)}
    </section>
  )
  if (payments.length === 0 && !hasBalanceDue) return null
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-[#d9ded6]">
      <h2 className="bg-[#f1f3f5] px-3 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#526071]">Payments received</h2>
      {payments.length === 0 && <p className="px-3 py-2 text-[11px] text-[#5b6760]">No payments received.</p>}
      {payments.map((payment) => <div key={payment.id} className="grid grid-cols-[minmax(0,1.3fr)_auto_auto] gap-x-3 border-t border-[#e6e9e3] px-3 py-2 text-[11px]">
        <span className="min-w-0 font-mono font-semibold">{payment.receiptNumber}</span><span className="font-mono text-[#5b6760]">{formatDateIN(payment.paymentDate)}</span>        <span className="text-right font-mono font-semibold">{formatPaise(payment.amount)}</span>
        <span className="col-span-3 text-[#5b6760]">{payment.mode}{payment.reference ? ` · ${payment.reference}` : ''}</span>
      </div>)}
      {hasBalanceDue && <div className="flex items-baseline justify-between gap-3 border-t border-[#e6e9e3] bg-[#fff4cb] px-3 py-2 text-[12px] font-bold text-[#8a4b08]">
        <span>Balance due by {formatDateIN(invoice.dueDate)}</span>
        <span className="shrink-0 font-mono tabular-nums">{formatPaise(invoice.outstandingAmount)}</span>
      </div>}
    </section>
  )
}

export function InvoiceDocumentFooter({ invoice, business, isProforma, hasBalanceDue }: FooterProps) {
  const taxableValue = invoice.subtotal - invoice.discountTotal
  return (
    <>
      <div className="mt-4 grid gap-4 sm:grid-cols-[1.2fr_0.85fr]">
        <div className="min-w-0">
          <div className="rounded-xl border border-[#e1e5e8] bg-[#f7f8f9] p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#68736e]">Amount in words</p>
            <p className="mt-1.5 text-[12px] font-semibold leading-5 text-[#182420]">Rupees {amountInWords(invoice.total)} Only</p>
          </div>
          <p className="mt-1.5 text-[10px] leading-4 text-[#5b6760]">{invoice.placeOfSupply && business.stateCode && invoice.placeOfSupply !== business.stateCode ? 'Inter-state supply: IGST applies.' : 'Intra-state supply: GST is split into CGST and SGST.'}</p>
        </div>
        <div className="min-w-0">
          <TaxRow label="Taxable value" value={taxableValue} />
          <TaxRow label="Pass-through (no GST)" value={invoice.passThroughTotal} />
          <TaxRow label="CGST" value={invoice.cgst} /><TaxRow label="SGST" value={invoice.sgst} /><TaxRow label="IGST" value={invoice.igst} />
          <TaxRow label="TCS" value={invoice.tcs} /><TaxRow label="Round-off" value={invoice.roundOff} />
          <div className="mt-1 flex items-baseline justify-between gap-4 border-t-2 border-[#25313c] pt-2 text-[15px] font-bold"><span>Total</span><span className="font-mono tabular-nums">{formatPaise(invoice.total)}</span></div>
        </div>
      </div>

      <div className="mt-4 grid items-start gap-3 sm:grid-cols-2">
        <PaymentHistory invoice={invoice} business={business} isProforma={isProforma} hasBalanceDue={hasBalanceDue} />
        <PaymentInfo invoice={invoice} business={business} isProforma={isProforma} />
      </div>

      {(invoice.notes || business.terms) && <div className="mt-5 border-t border-[#e1e5e8] pt-3 text-[10px] leading-4 text-[#5b6760]">
        {invoice.notes && <p className="mb-1 whitespace-pre-line">{invoice.notes}</p>}
        {business.terms && <><p className="font-bold text-[#182420]">Terms</p><p className="whitespace-pre-line">{business.terms}</p></>}
      </div>}
      <div className="mt-7 flex justify-end">
        <div className="w-44 border-t border-[#8a9490] pt-1.5 text-right text-[10px] text-[#5b6760]"><p className="font-semibold text-[#182420]">For {business.name}</p><p className="mt-0.5">Authorised signatory</p></div>
      </div>
    </>
  )
}
