import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { queryKeys } from '@/lib/query-keys'
import type { Invoice } from '@/features/billing/types/invoice'

/** PAYMENT_VOIDED -> "Payment voided" */
function actionLabel(action: string): string {
  return action
    .toLowerCase()
    .split('_')
    .map((word, i) => (i === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word))
    .join(' ')
}

/**
 * Audit trail for this invoice: its own lifecycle actions (created, converted,
 * cancelled) plus anything done to its payments (recorded, voided).
 */
export function InvoiceActivity({ invoice }: { invoice: Invoice }) {
  const paymentIds = new Set((invoice.payments ?? []).map((payment) => payment.id))
  const activityQuery = useQuery({
    queryKey: queryKeys.audit.list({}),
    queryFn: ({ signal }) => api.listAuditLogs({ page: 1, limit: 100 }, { signal }),
  })

  const entries = (activityQuery.data?.items ?? []).filter(
    (entry) =>
      (entry.entity === 'Invoice' && entry.entityId === invoice.id) ||
      (entry.entity === 'Payment' && paymentIds.has(entry.entityId)),
  )

  if (activityQuery.isPending || entries.length === 0) return null

  return (
    <section aria-label="Activity" className="no-print rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
      <div className="border-b border-border pb-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">History</p>
        <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Activity</h2>
      </div>
      <ol className="mt-3 divide-y divide-border">
        {entries.map((entry) => (
          <li key={entry.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2.5">
            <span className="min-w-0 flex-1 basis-48 text-sm font-medium text-foreground">{actionLabel(entry.action)}</span>
            <span className="font-mono text-xs text-muted-foreground">{formatDate(entry.at)}</span>
            <span className="text-xs text-muted-foreground">
              {entry.user ? entry.user.name : 'System'}
              {typeof entry.details?.reason === 'string' && entry.details.reason ? ` · ${entry.details.reason}` : ''}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
