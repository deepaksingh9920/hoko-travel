import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { formatDate, formatIndianCount, formatPaiseWhole } from '@/lib/format'
import type { Payment } from '@/features/billing/types/payment'
import type { PaginatedResult } from '@/lib/types/common'
interface ReceiptsRegisterProps {
  receipts: Payment[]
  meta?: PaginatedResult<Payment>['meta']
  page: number
  onPageChange: (updater: (page: number) => number) => void
  isPending: boolean
  hasError: boolean
  onRetry: () => void
  previewId: string
  onSelect: (id: string) => void
}

export function ReceiptsRegister({
  receipts,
  meta,
  page,
  onPageChange,
  isPending,
  hasError,
  onRetry,
  previewId,
  onSelect,
}: ReceiptsRegisterProps) {
  return (
  <section aria-label="Receipts" className="rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
    <div className="border-b border-border pb-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Receipts</p>
      <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Recent receipts</h2>
    </div>
    {isPending ? (
      <div aria-busy="true" className="mt-3 grid gap-2">
        <span className="sr-only">Loading receipts…</span>
        <Skeleton className="h-16 rounded-xl" />
        <Skeleton className="h-16 rounded-xl" />
      </div>
    ) : hasError ? (
      <div role="alert" className="mt-3">
        <p className="text-sm font-medium text-destructive">Couldn’t load receipts. Please try again.</p>
        <Button
          type="button" variant="outline" size="sm" className="mt-2 rounded-xl"
          onClick={onRetry}
        >
          Retry
        </Button>
      </div>
    ) : receipts.length === 0 ? (
      <p className="py-8 text-center text-sm text-muted-foreground">No receipts yet.</p>
    ) : (
      <>
        <ul className="mt-3 grid gap-1">
          {receipts.map((receipt) => (
            <li key={receipt.id} className="min-w-0">
              <button
                type="button"
                aria-pressed={previewId === receipt.id}
                onClick={() => onSelect(receipt.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  previewId === receipt.id ? 'bg-primary/10 ring-1 ring-primary/30' : ''
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-mono font-bold">{receipt.receiptNumber}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {formatDate(receipt.paymentDate)} · {receipt.mode} ·{' '}
                    {receipt.invoice?.client?.name ?? 'Client'}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-mono font-bold">{formatPaiseWhole(receipt.amount)}</span>
                  {receipt.voidedAt && (
                    <span className="block font-mono text-[11px] font-bold uppercase text-destructive">
                      Voided
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {meta && (
          <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
            <Button
              type="button" variant="outline" size="sm" className="rounded-xl"
              disabled={page <= 1} onClick={() => onPageChange((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="font-mono text-xs text-muted-foreground">
              Page {formatIndianCount(meta.page)} of {formatIndianCount(meta.totalPages)}
            </span>
            <Button
              type="button" variant="outline" size="sm" className="rounded-xl"
              disabled={page >= meta.totalPages} onClick={() => onPageChange((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </>
    )}
  </section>
  )
}
