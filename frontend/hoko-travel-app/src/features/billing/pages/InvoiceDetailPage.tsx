import { useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Printer, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ApiError, api } from '@/lib/api'
import { shareInvoice } from '@/features/billing/data/share'
import { openWhatsAppReminder } from '@/features/billing/data/reminder'
import { formatDate, formatPaiseWhole } from '@/lib/format'
import { queryKeys } from '@/lib/query-keys'
import { cn } from '@/lib/utils'
import type { Payment } from '@/features/billing/types/payment'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { InvoiceDocument } from '../components/InvoiceDocument'
import { InvoicePaymentsSection } from '../components/InvoicePaymentsSection'

type ConfirmKind =
  | { kind: 'convert' }
  | { kind: 'cancel' }
  | { kind: 'void'; payment: Payment }

function DetailSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-3">
      <span className="sr-only">Loading invoice…</span>
      <Skeleton className="h-36 rounded-2xl" />
      <Skeleton className="h-[480px] rounded-2xl" />
      <Skeleton className="h-48 rounded-2xl" />
    </div>
  )
}

export function InvoiceDetailPage() {
  const { invoiceId } = useParams()
  const queryClient = useQueryClient()
  const [searchParams] = useSearchParams()
  const [confirm, setConfirm] = useState<ConfirmKind | null>(null)
  const collect = searchParams.get('collect') === '1'

  const invoiceQuery = useQuery({
    queryKey: queryKeys.invoices.detail(invoiceId ?? ''),
    queryFn: ({ signal }) => api.getInvoice(invoiceId ?? '', { signal }),
    enabled: !!invoiceId,
  })
  const businessQuery = useQuery({
    queryKey: queryKeys.businesses.current,
    queryFn: ({ signal }) => api.getCurrentBusiness({ signal }),
  })

  if (invoiceQuery.isPending || businessQuery.isPending) return <DetailSkeleton />

  if (invoiceQuery.error || !invoiceQuery.data || !businessQuery.data) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
      >
        <span>Couldn’t load this invoice. Please try again.</span>
        <Button
          type="button" variant="outline" size="sm"
          onClick={() => void invoiceQuery.refetch()} className="shrink-0 rounded-xl"
        >
          Retry
        </Button>
      </div>
    )
  }

  const invoice = invoiceQuery.data
  const cancelled = !!invoice.cancelledAt

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.invoices.detail(invoice.id) })
    await queryClient.invalidateQueries({ queryKey: queryKeys.bookings.detail(invoice.bookingId) })
    await queryClient.invalidateQueries({ queryKey: queryKeys.receipts.all })
  }

  const onShare = async () => {
    try {
      const how = await shareInvoice(`Invoice ${invoice.number}`, window.location.href)
      toast.success(how === 'shared' ? 'Invoice shared' : 'Invoice link copied')
    } catch {
      toast.error('Could not share this invoice.')
    }
  }

  const runConfirm = async () => {
    if (!confirm) return
    try {
      if (confirm.kind === 'convert') {
        const converted = await api.convertInvoice(invoice.id)
        toast.success(`Converted to ${converted.number}.`)
      } else if (confirm.kind === 'cancel') {
        await api.cancelInvoice(invoice.id)
        toast.success('Invoice cancelled.')
      } else {
        await api.voidPayment(confirm.payment.id, 'Voided from invoice detail')
        toast.success(`Payment ${confirm.payment.receiptNumber} voided.`)
      }
      await invalidate()
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Action failed. Please try again.')
    } finally {
      setConfirm(null)
    }
  }

  const confirmCopy =
    confirm?.kind === 'convert'
      ? { title: 'Convert to tax invoice?', description: `${invoice.number} will become a tax invoice with a new tax invoice number.`, confirmLabel: 'Convert invoice' }
      : confirm?.kind === 'cancel'
        ? { title: 'Cancel this invoice?', description: `${invoice.number} will be cancelled and excluded from outstanding. This cannot be undone.`, confirmLabel: 'Cancel invoice' }
        : confirm?.kind === 'void'
          ? { title: 'Void this payment?', description: `${confirm.payment.receiptNumber} · ${formatPaiseWhole(confirm.payment.amount)}. This cannot be undone.`, confirmLabel: 'Void payment' }
          : { title: '', description: '', confirmLabel: '' }

  const isDesktop = typeof window !== 'undefined' && !!window.matchMedia?.('(min-width: 640px)').matches

  return (
    <div className="grid gap-3 [&>*]:min-w-0">
      <section aria-label="Invoice summary" className="no-print rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
        <div className="border-b border-border pb-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                {cancelled ? 'Cancelled invoice' : invoice.docType === 'PROFORMA' ? 'Proforma' : 'Tax invoice'}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <h1 className="font-mono text-2xl font-bold tracking-tight">{invoice.number}</h1>
                {!isDesktop && (
                  <div className="flex items-center gap-1">
                    <Button type="button" variant="outline" size="icon" className="size-11 shrink-0 rounded-xl" aria-label="Print invoice" onClick={() => window.print()}><Printer className="size-4" aria-hidden="true" /></Button>
                    <Button type="button" variant="outline" size="icon" className="size-11 shrink-0 rounded-xl" aria-label="Share invoice" onClick={() => void onShare()}><Share2 className="size-4" aria-hidden="true" /></Button>
                  </div>
                )}
              </div>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {invoice.client && <Link to={`/clients/${invoice.client.id}`} className="font-semibold text-primary underline-offset-2 hover:underline">{invoice.client.name}</Link>}
                {invoice.booking && <><span> · </span><Link to={`/bookings/${invoice.booking.id}`} className="font-semibold text-primary underline-offset-2 hover:underline">{invoice.booking.title}</Link></>}
              </p>
            </div>

            {isDesktop && (
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" className="h-9 rounded-xl" onClick={() => window.print()}><Printer className="size-4" aria-hidden="true" />Print</Button>
                <Button type="button" variant="outline" className="h-9 rounded-xl" onClick={() => void onShare()}><Share2 className="size-4" aria-hidden="true" />Share</Button>
                {!cancelled && invoice.outstandingAmount > 0 && <Button type="button" variant="outline" className="h-9 rounded-xl" onClick={() => openWhatsAppReminder(invoice, businessQuery.data)}>Send reminder</Button>}
                {!cancelled && invoice.docType === 'PROFORMA' && <Button type="button" className="h-9 rounded-xl" onClick={() => setConfirm({ kind: 'convert' })}>Convert to tax invoice</Button>}
                {!cancelled && invoice.paidAmount === 0 && <Button type="button" variant="outline" className="h-9 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setConfirm({ kind: 'cancel' })}>Cancel invoice</Button>}
              </div>
            )}
          </div>

          {!isDesktop && !cancelled && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {invoice.outstandingAmount > 0 && <Button type="button" variant="outline" className="h-9 rounded-xl" onClick={() => openWhatsAppReminder(invoice, businessQuery.data)}>Send reminder</Button>}
              {invoice.docType === 'PROFORMA' && <Button type="button" className="h-9 rounded-xl" onClick={() => setConfirm({ kind: 'convert' })}>Convert to tax invoice</Button>}
              {invoice.paidAmount === 0 && <Button type="button" variant="outline" className="h-9 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setConfirm({ kind: 'cancel' })}>Cancel invoice</Button>}
            </div>
          )}
        </div>

        <dl className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {[{ label: 'Invoice date', value: formatDate(invoice.invoiceDate) }, { label: 'Due date', value: formatDate(invoice.dueDate) }, { label: 'Status', value: invoice.paymentStatus?.replaceAll('_', ' ') ?? '—' }, { label: 'Place of supply', value: invoice.placeOfSupply || '—' }].map((item) => (
            <div key={item.label} className="min-w-0">
              <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{item.label}</dt>
              <dd className="mt-1.5 font-mono text-sm text-foreground">{item.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-5 grid grid-cols-2 gap-x-8 gap-y-4 border-t border-border pt-5 sm:grid-cols-3">
          <div><p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Total</p><p className="mt-1.5 font-mono text-2xl font-bold tracking-tight">{formatPaiseWhole(invoice.total)}</p></div>
          <div><p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Paid</p><p className="mt-1.5 font-mono text-2xl font-bold tracking-tight text-[var(--success)]">{formatPaiseWhole(invoice.paidAmount)}</p></div>
          <div><p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Outstanding</p><p className={cn('mt-1.5 font-mono text-2xl font-bold tracking-tight', invoice.outstandingAmount > 0 ? 'text-destructive' : 'text-muted-foreground')}>{formatPaiseWhole(invoice.outstandingAmount)}</p></div>
        </div>
      </section>

      <InvoiceDocument invoice={invoice} business={businessQuery.data} />

      <InvoicePaymentsSection invoice={invoice} defaultOpenPayment={collect} onVoid={(payment) => setConfirm({ kind: 'void', payment })} />

      <ConfirmDialog
        open={confirm !== null}
        title={confirmCopy.title}
        destructive={confirm?.kind !== 'convert'}
        description={confirmCopy.description}
        confirmLabel={confirmCopy.confirmLabel}
        onConfirm={runConfirm}
        onCancel={() => setConfirm(null)}
      />
    </div>
  )
}
