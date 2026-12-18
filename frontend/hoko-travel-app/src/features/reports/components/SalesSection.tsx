import { invoiceRowStatusToneClass, paymentStatusLabel } from '@/features/billing/data/format-status'
import { formatDate, formatIndianCount, formatPaiseWhole } from '@/lib/format'
import type { Invoice } from '@/features/billing/types/invoice'
import { useMediaQuery } from '@/lib/use-media-query'

const thCls = 'py-2 pr-3 text-left font-semibold'
const tdCls = 'py-2.5 pr-3'

export function SalesSection({ rows, bare }: { rows: Invoice[]; bare?: boolean }) {
    const smUp = useMediaQuery('(min-width: 640px)')
return (
    <section aria-label="Sales register" className={bare ? '' : 'rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4'}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className={bare ? 'text-sm font-medium text-foreground' : 'font-display text-xl font-bold tracking-tight'}>
          {bare ? 'Sales' : 'Sales register'}
        </h2>
        <p className="font-mono text-[11px] text-muted-foreground">{formatIndianCount(rows.length)} invoice{rows.length === 1 ? '' : 's'}</p>
      </div>

      {rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No invoices match this period.</p>
      ) : (
        <>
          {!smUp ? (
          <div className="mt-3 divide-y divide-border">
            {rows.map((i) => (
              <div key={i.id} className="grid gap-1.5 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-mono text-sm font-bold">{i.number}</p>
                    <p className="mt-0.5 truncate text-sm text-muted-foreground">{i.client?.name ?? '—'}</p>
                  </div>
                  <p className="shrink-0 font-mono text-sm font-semibold">{formatPaiseWhole(i.total)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className="font-mono">{formatDate(i.invoiceDate)}</span>
                  <span>{i.docType === 'PROFORMA' ? 'Proforma' : 'Tax invoice'}</span>
                  <span className={`font-semibold ${invoiceRowStatusToneClass(i)}`}>{i.cancelledAt ? 'Cancelled' : paymentStatusLabel(i.paymentStatus)}</span>
                </div>
              </div>
            ))}
          </div>
          ) : (
          <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Sales register table">
            <table className="w-full min-w-[680px] table-fixed text-left text-sm">
              <colgroup><col className="w-[20%]" /><col className="w-[12%]" /><col className="w-[20%]" /><col className="w-[12%]" /><col className="w-[16%]" /><col className="w-[20%]" /></colgroup>
              <thead>
                <tr className="border-b border-border text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                  <th scope="col" className={thCls}>Invoice</th>
                  <th scope="col" className={thCls}>Date</th>
                  <th scope="col" className={thCls}>Client</th>
                  <th scope="col" className={thCls}>Type</th>
                  <th scope="col" className={`${thCls} pr-10 text-right`}>Total</th>
                  <th scope="col" className={`${thCls} pl-2`}>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((i) => (
                  <tr key={i.id} className="border-b border-border transition-colors last:border-b-0 hover:bg-muted/60">
                    <td className={`${tdCls} truncate font-mono font-bold`}>{i.number}</td>
                    <td className={`${tdCls} truncate font-mono text-xs`}>{formatDate(i.invoiceDate)}</td>
                    <td className={`${tdCls} truncate`}>{i.client?.name ?? '—'}</td>
                    <td className={tdCls}>{i.docType === 'PROFORMA' ? 'Proforma' : 'Tax invoice'}</td>
                    <td className={`${tdCls} pr-10 text-right font-mono`}>{formatPaiseWhole(i.total)}</td>
                    <td className={`${tdCls} pl-4 font-semibold ${invoiceRowStatusToneClass(i)}`}>{i.cancelledAt ? 'Cancelled' : paymentStatusLabel(i.paymentStatus)}</td>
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
