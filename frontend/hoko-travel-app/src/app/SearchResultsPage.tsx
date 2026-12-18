import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { queryKeys } from '@/lib/query-keys'
import { formatPaiseWhole } from '@/lib/format'

interface Row { key: string; to: string; primary: string; secondary: string }
interface Section { title: string; viewAll: string; rows: Row[] }

const itemsOf = <T,>(r: PromiseSettledResult<{ items: T[] }>): T[] =>
  (r.status === 'fulfilled' ? r.value.items : [])

/** Universal search: one query across clients, bookings, invoices and receipts. */
export function SearchResultsPage() {
  const [searchParams] = useSearchParams()
  const q = (searchParams.get('q') ?? searchParams.get('search') ?? '').trim()
  const encoded = encodeURIComponent(q)

  const resultsQuery = useQuery({
    queryKey: queryKeys.search(q),
    enabled: q.length > 0,
    queryFn: async () => {
      const settled = await Promise.allSettled([
        api.listClients({ search: q, limit: 5 }),
        api.listBookings({ search: q, limit: 5 }),
        api.listInvoices({ search: q, limit: 5 }),
        api.listReceipts({ search: q, limit: 5 }),
      ])
      const allFailed = settled.every((r) => r.status === 'rejected')
      const sections: Section[] = [
        {
          title: 'Clients', viewAll: `/clients?search=${encoded}`,
          rows: itemsOf(settled[0]).map((c) => ({
            key: c.id, to: `/clients/${c.id}`, primary: c.name,
            secondary: [c.phone, c.email].filter(Boolean).join(' · ') || 'Client',
          })),
        },
        {
          title: 'Bookings', viewAll: `/bookings?search=${encoded}`,
          rows: itemsOf(settled[1]).map((b) => ({
            key: b.id, to: `/bookings/${b.id}`, primary: b.title,
            secondary: [b.destination, b.client?.name].filter(Boolean).join(' · '),
          })),
        },
        {
          title: 'Invoices', viewAll: `/invoices?search=${encoded}`,
          rows: itemsOf(settled[2]).map((inv) => ({
            key: inv.id, to: `/invoices/${inv.id}`, primary: inv.number,
            secondary: [inv.client?.name, formatPaiseWhole(inv.total)].filter(Boolean).join(' · '),
          })),
        },
        {
          title: 'Receipts', viewAll: `/payments?search=${encoded}`,
          rows: itemsOf(settled[3]).map((r) => ({
            key: r.id, to: `/payments?search=${encodeURIComponent(r.receiptNumber)}`, primary: r.receiptNumber,
            secondary: [r.invoice?.client?.name, formatPaiseWhole(r.amount)].filter(Boolean).join(' · '),
          })),
        },
      ]
      return { sections, allFailed }
    },
  })

  const cardCls = 'rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4'
  const sections = resultsQuery.data?.sections ?? []
  const hasResults = sections.some((s) => s.rows.length > 0)

  return (
    <div className="grid gap-3 [&>*]:min-w-0">
      <section aria-label="Search" className={cardCls}>
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Search</p>
        <h2 className="mt-2 font-display text-xl font-bold tracking-tight">{q ? `Results for “${q}”` : 'Find anything'}</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {q ? 'Clients, bookings, invoices and receipts matching your search.' : 'Type in the search box above to search clients, bookings, invoices and receipts together.'}
        </p>
      </section>

      {q && resultsQuery.isPending && (
        <section aria-label="Searching" className={cardCls}>
          <div className="grid gap-3">
            <Skeleton className="h-5 w-40" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" />
          </div>
        </section>
      )}

      {q && resultsQuery.data?.allFailed && (
        <section aria-label="Search failed" className={cardCls}>
          <p className="text-sm text-muted-foreground">Couldn’t load search results.</p>
          <Button variant="outline" className="mt-3 rounded-xl" onClick={() => void resultsQuery.refetch()}>Retry</Button>
        </section>
      )}

      {q && resultsQuery.isSuccess && !resultsQuery.data.allFailed && !hasResults && (
        <section aria-label="No results" className={cardCls}>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">No matches</p>
          <h3 className="mt-2 font-display text-lg font-bold tracking-tight">No results for “{q}”</h3>
          <p className="mt-1.5 text-sm text-muted-foreground">Try a name, invoice number, or phone.</p>
        </section>
      )}

      {q && resultsQuery.isSuccess && !resultsQuery.data.allFailed && hasResults && (
        <div className="grid gap-3 xl:grid-cols-2 [&>*]:min-w-0">
          {sections.filter((s) => s.rows.length > 0).map((s) => (
            <section key={s.title} aria-label={s.title} className={cardCls}>
              <div className="flex items-baseline justify-between gap-3 border-b border-border pb-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{s.title}</p>
                  <h3 className="mt-2 font-display text-lg font-bold tracking-tight">{s.rows.length} match{s.rows.length === 1 ? '' : 'es'}</h3>
                </div>
                <Link to={s.viewAll} className="shrink-0 text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline">
                  View all
                </Link>
              </div>
              <ul className="mt-2 divide-y divide-border">
                {s.rows.map((r) => (
                  <li key={r.key}>
                    <Link to={r.to} className="group flex min-h-11 items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted/40">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{r.primary}</span>
                        {r.secondary && <span className="block truncate text-xs text-muted-foreground">{r.secondary}</span>}
                      </span>
                      <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
