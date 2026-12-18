import { formatDate, formatIndianCount, formatPaiseWhole } from '@/lib/format'
import type { Payment } from '@/features/billing/types/payment'
import { useMediaQuery } from '@/lib/use-media-query'

const thCls = 'py-2 pr-3 text-left font-semibold'
const tdCls = 'py-2.5 pr-3'

export function ReceiptsSection({ rows, bare }: { rows: Payment[]; bare?: boolean }) {
    const smUp = useMediaQuery('(min-width: 640px)')
return (
    <section aria-label="Receipts register" className={bare ? '' : 'rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4'}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className={bare ? 'text-sm font-medium text-foreground' : 'font-display text-xl font-bold tracking-tight'}>
          {bare ? 'Receipts' : 'Receipts register'}
        </h2>
        <p className="font-mono text-[11px] text-muted-foreground">{formatIndianCount(rows.length)} receipt{rows.length === 1 ? '' : 's'}</p>
      </div>

      {rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No receipts match this period.</p>
      ) : (
        <>
          {!smUp ? (
          <div className="mt-3 divide-y divide-border">
            {rows.map((r) => (
              <div key={r.id} className="grid gap-1.5 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-mono text-sm font-bold">{r.receiptNumber}</p>
                    <p className="mt-0.5 truncate text-sm text-muted-foreground">{r.invoice?.client?.name ?? '—'}</p>
                  </div>
                  <p className="shrink-0 font-mono text-sm font-semibold">
                    {formatPaiseWhole(r.amount)}
                    {r.voidedAt && <span className="ml-2 font-mono text-[11px] font-bold uppercase text-destructive">Voided</span>}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className="font-mono">{formatDate(r.paymentDate)}</span>
                  <span className="font-mono">{r.invoice?.number ?? '—'}</span>
                  <span>{r.mode}</span>
                </div>
              </div>
            ))}
          </div>
          ) : (
          <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Receipts register table">
            <table className="w-full min-w-[700px] table-fixed text-left text-sm">
              <colgroup><col className="w-[20%]" /><col className="w-[12%]" /><col className="w-[18%]" /><col className="w-[20%]" /><col className="w-[10%]" /><col className="w-[20%]" /></colgroup>
              <thead>
                <tr className="border-b border-border text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                  <th scope="col" className={thCls}>Receipt</th>
                  <th scope="col" className={thCls}>Date</th>
                  <th scope="col" className={thCls}>Invoice</th>
                  <th scope="col" className={thCls}>Client</th>
                  <th scope="col" className={thCls}>Mode</th>
                  <th scope="col" className={`${thCls} pl-4 text-right`}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-border transition-colors last:border-b-0 hover:bg-muted/60">
                    <td className={`${tdCls} truncate font-mono font-bold`}>{r.receiptNumber}</td>
                    <td className={`${tdCls} truncate font-mono text-xs`}>{formatDate(r.paymentDate)}</td>
                    <td className={`${tdCls} truncate font-mono`}>{r.invoice?.number ?? '—'}</td>
                    <td className={`${tdCls} truncate`}>{r.invoice?.client?.name ?? '—'}</td>
                    <td className={tdCls}>{r.mode}</td>
                    <td className={`${tdCls} pl-4 text-right font-mono`}>
                      {formatPaiseWhole(r.amount)}
                      {r.voidedAt && <span className="ml-2 font-mono text-[11px] font-bold uppercase text-destructive">Voided</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
        </>
      )}
    </section>
  )
}
