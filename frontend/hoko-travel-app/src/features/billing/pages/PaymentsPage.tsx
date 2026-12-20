import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ApiError, api } from '@/lib/api'
import { formatPaiseWhole } from '@/lib/format'
import { queryKeys } from '@/lib/query-keys'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FormDialog } from '@/components/shared/FormDialog'
import { ReceiptDocument } from '../components/ReceiptDocument'
import { ReceiptsRegister } from '../components/ReceiptsRegister'
import { RecordPaymentForm } from '../components/RecordPaymentForm'
import { InvoicePicker } from '../components/InvoicePicker'
import type { Invoice } from '@/features/billing/types'

const PAGE_SIZE = 20

export function PaymentsPage() {
  const queryClient = useQueryClient()
  const location = useLocation()
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [searchParams] = useSearchParams()
  const appliedSearch = searchParams.get('search') ?? ''
  const [recordOpen, setRecordOpen] = useState(() => searchParams.get('new') === '1')
  useEffect(() => setPage(1), [appliedSearch])
  useEffect(() => {
    if (searchParams.get('new') === '1') setRecordOpen(true)
  }, [searchParams])
  const [selectedReceiptId, setSelectedReceiptId] = useState<string | null>(null)
  const [pickerSearch, setPickerSearch] = useState('')
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null)
  const [confirmVoid, setConfirmVoid] = useState(false)

  useEffect(() => {
    const open = () => setRecordOpen(true)
    window.addEventListener('hoko:record-payment', open)
    return () => window.removeEventListener('hoko:record-payment', open)
  }, [])
  useEffect(() => {
    const state = location.state as { openNew?: string } | null
    if (state?.openNew === 'hoko:record-payment') {
      setRecordOpen(true)
      navigate(location.pathname + location.search, { replace: true, state: null })
    }
  }, [location, navigate])

  const receiptsQuery = useQuery({
    queryKey: queryKeys.receipts.list({ page, limit: PAGE_SIZE, search: appliedSearch || undefined }),
    queryFn: ({ signal }) =>
      api.listReceipts({ page, limit: PAGE_SIZE, search: appliedSearch || undefined }, { signal }),
  })
  const pickerQuery = useQuery({
    queryKey: queryKeys.invoices.list({ search: pickerSearch || undefined, limit: 100 }),
    queryFn: ({ signal }) =>
      api.listInvoices({ search: pickerSearch || undefined, page: 1, limit: 100 }, { signal }),
    enabled: recordOpen,
  })

  const receipts = receiptsQuery.data?.items ?? []
  const meta = receiptsQuery.data?.meta
  const previewId = selectedReceiptId ?? receipts[0]?.id ?? ''

  const receiptQuery = useQuery({
    queryKey: queryKeys.receipts.detail(previewId),
    queryFn: ({ signal }) => api.getReceipt(previewId, { signal }),
    enabled: !!previewId,
  })

  const pickerInvoices = pickerQuery.data?.items ?? []

  const closeRecord = () => {
    setRecordOpen(false)
    setPickerSearch('')
    setSelectedInvoice(null)
  }

  const handleVoid = async () => {
    if (!receiptQuery.data) return
    try {
      await api.voidPayment(previewId, 'Voided from Payments console')
      await queryClient.invalidateQueries({ queryKey: queryKeys.receipts.all })
      toast.success(`Payment ${receiptQuery.data.receiptNumber} voided.`)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not void the payment.')
    } finally {
      setConfirmVoid(false)
    }
  }

  return (
    <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] [&>*]:min-w-0">
      <div className="grid gap-3 [&>*]:min-w-0">
        <ReceiptsRegister
          receipts={receipts}
          meta={meta}
          page={page}
          onPageChange={setPage}
          isPending={receiptsQuery.isPending}
          hasError={!!receiptsQuery.error}
          onRetry={() => void receiptsQuery.refetch()}
          previewId={previewId}
          onSelect={setSelectedReceiptId}
        />
      </div>

      <section aria-label="Receipt preview" className="grid content-start gap-3 [&>*]:min-w-0">
        {receiptQuery.data ? (
          <ReceiptDocument receipt={receiptQuery.data} onPrint={() => window.print()} onVoid={receiptQuery.data.voidedAt ? undefined : () => setConfirmVoid(true)} />
        ) : (
          <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            {receiptsQuery.isPending ? 'Loading receipts…' : 'Select a receipt to preview.'}
          </div>
        )}
      </section>

      <FormDialog
        open={recordOpen}
        onOpenChange={(o) => { if (!o) closeRecord(); else setRecordOpen(true) }}
        size="md"
        className="sm:h-auto"
        title="Record payment"
        description="Select an invoice, enter the payment details, and save the receipt."
      >
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5 max-[640px]:px-4">
          <div className="grid gap-5">
            <InvoicePicker
              search={pickerSearch}
              onSearchChange={setPickerSearch}
              invoices={pickerInvoices}
              isPending={pickerQuery.isPending}
              selected={selectedInvoice}
              onSelect={setSelectedInvoice}
              onClear={() => setSelectedInvoice(null)}
            />
            <RecordPaymentForm
              layout="popup"
              invoice={selectedInvoice}
              onRecorded={(payment) => { setSelectedReceiptId(payment.id); closeRecord() }}
              onCancel={closeRecord}
            />
          </div>
        </div>
      </FormDialog>

      <ConfirmDialog
        open={confirmVoid}
        title="Void this payment?"
        destructive
        description={receiptQuery.data ? `${receiptQuery.data.receiptNumber} · ${formatPaiseWhole(receiptQuery.data.amount)}. This cannot be undone.` : ''}
        confirmLabel="Void payment"
        onConfirm={handleVoid}
        onCancel={() => setConfirmVoid(false)}
      />
    </div>
  )
}
