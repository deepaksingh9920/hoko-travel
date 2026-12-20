import { useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ApiError, api } from '@/lib/api'
import { fetchAllInvoices } from '@/features/billing/data/list-all'
import { fetchAllBookings } from '@/features/bookings/data/list-all'
import { formatDate, formatIndianCount, formatPaiseWhole, INDIAN_STATES } from '@/lib/format'
import { queryKeys } from '@/lib/query-keys'
import { useSession } from '@/lib/session/session'
import { cn } from '@/lib/utils'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FormDialog } from '@/components/shared/FormDialog'
import { ClientForm } from '../components/ClientForm'
import { ClientHistory } from '../components/ClientHistory'

function stateName(code: string | null): string {
  if (!code) return '—'
  return INDIAN_STATES.find((s) => s.code === code)?.name ?? code
}

export function ClientDetailPage() {
  const { clientId } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { role } = useSession()
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const clientQuery = useQuery({
    queryKey: queryKeys.clients.detail(clientId ?? ''),
    queryFn: ({ signal }) => api.getClient(clientId ?? '', { signal }),
    enabled: !!clientId,
  })
  const bookingsQuery = useQuery({
    queryKey: queryKeys.bookings.list({ clientId }),
    queryFn: ({ signal }) => fetchAllBookings({ clientId }, signal),
    enabled: !!clientId,
  })
  const invoicesQuery = useQuery({
    queryKey: queryKeys.invoices.list({ clientId, limit: 100 }),
    queryFn: ({ signal }) => fetchAllInvoices({ clientId }, signal),
    enabled: !!clientId,
  })

  if (clientQuery.isPending) {
    return (
      <div aria-busy="true" className="grid gap-3">
        <span className="sr-only">Loading client…</span>
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    )
  }

  if (clientQuery.error || !clientQuery.data) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
        <span>Couldn’t load this client. Please try again.</span>
        <Button type="button" variant="outline" size="sm" onClick={() => void clientQuery.refetch()} className="shrink-0 rounded-xl">Retry</Button>
      </div>
    )
  }

  const client = clientQuery.data
  const bookings = bookingsQuery.data?.bookings ?? []
  const invoices = invoicesQuery.data?.invoices ?? []
  const invoiced = invoices.reduce((s, i) => s + (i.cancelledAt ? 0 : i.total), 0)
  const paid = invoices.reduce((s, i) => s + i.paidAmount, 0)
  const outstanding = invoices.reduce((s, i) => s + i.outstandingAmount, 0)

  const runDelete = async () => {
    try {
      await api.deleteClient(client.id)
      await queryClient.invalidateQueries({ queryKey: queryKeys.clients.all })
      toast.success(`Client ${client.name} deleted`)
      navigate('/clients')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not delete the client.')
    } finally {
      setConfirmDelete(false)
    }
  }

  const stats = [
    { label: 'Bookings', value: formatIndianCount(bookings.length) },
    { label: 'Invoiced', value: formatPaiseWhole(invoiced) },
    { label: 'Paid', value: formatPaiseWhole(paid), tone: 'text-[var(--success)]' },
    { label: 'Outstanding', value: formatPaiseWhole(outstanding), tone: outstanding > 0 ? 'text-destructive' : 'text-muted-foreground' },
  ]

  return (
    <div className="grid gap-3 [&>*]:min-w-0">
      <section aria-label="Client summary" className="rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Client</p>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight">{client.name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">Client since {formatDate(client.createdAt)}</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button variant="outline" className="h-9 rounded-xl" onClick={() => setEditing(true)}>Edit client</Button>
            {role === 'OWNER' && <Button variant="outline" className="h-9 rounded-xl border-destructive/30 text-destructive hover:text-destructive" onClick={() => setConfirmDelete(true)}>Delete client</Button>}
          </div>
        </div>

        <dl className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {[
            { label: 'Phone', value: client.phone ?? '—', mono: true },
            { label: 'Email', value: client.email ?? '—', mono: false },
            { label: 'GSTIN', value: client.gstin ?? '—', mono: true },
            { label: 'State', value: stateName(client.stateCode), mono: false },
          ].map((item) => (
            <div key={item.label} className="min-w-0">
              <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{item.label}</dt>
              <dd className={cn('mt-1.5 break-words text-sm text-foreground', item.mono && 'font-mono')}>{item.value}</dd>
            </div>
          ))}
        </dl>
        {client.address && (
          <div className="mt-4 border-t border-border pt-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Address</p>
            <p className="mt-1.5 text-sm text-foreground">{client.address}</p>
          </div>
        )}

        <div role="region" aria-label="Client totals" className="mt-5 grid grid-cols-2 gap-x-8 gap-y-4 border-t border-border pt-5">
          {stats.map((stat) => (
            <div key={stat.label}>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{stat.label}</p>
              <p className={cn('mt-1.5 font-mono text-2xl font-bold tracking-tight', stat.tone)}>{stat.value}</p>
            </div>
          ))}
        </div>
      </section>

      <ClientHistory bookings={bookings} invoices={invoices} bookingsPending={bookingsQuery.isPending} invoicesPending={invoicesQuery.isPending} />

      <FormDialog open={editing} onOpenChange={setEditing} size="sm" title="Edit client" description="Update the client details.">
        <ClientForm initial={client} onSaved={() => setEditing(false)} onCancel={() => setEditing(false)} />
      </FormDialog>

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete ${client.name}?`}
        destructive
        description="This client will be removed from the register. Existing bookings and invoices are kept."
        confirmLabel="Delete client"
        onConfirm={runDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  )
}
