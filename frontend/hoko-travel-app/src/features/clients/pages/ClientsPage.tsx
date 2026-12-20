import { useEffect, useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ChevronRight, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ApiError, api } from '@/lib/api'
import { formatIndianCount } from '@/lib/format'
import { queryKeys } from '@/lib/query-keys'
import { useSession } from '@/lib/session/session'
import type { Client } from '@/features/clients/types'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FormDialog } from '@/components/shared/FormDialog'
import { ClientForm } from '../components/ClientForm'
const PAGE_SIZE = 20

const initialsOf = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?'

export function ClientsPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const { role } = useSession()
  const [searchParams] = useSearchParams()
  const appliedSearch = searchParams.get('search') ?? ''
  const [page, setPage] = useState(1)
  useEffect(() => setPage(1), [appliedSearch])
  const [createOpen, setCreateOpen] = useState(() => searchParams.get('new') === '1')
  useEffect(() => { if (searchParams.get('new') === '1') setCreateOpen(true) }, [searchParams])
  useEffect(() => {
    const open = () => setCreateOpen(true)
    window.addEventListener('hoko:new-client', open)
    return () => window.removeEventListener('hoko:new-client', open)
  }, [])
  useEffect(() => {
    const state = location.state as { openNew?: string } | null
    if (state?.openNew === 'hoko:new-client') {
      setCreateOpen(true)
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location, navigate])
  const [editing, setEditing] = useState<Client | null>(null)
  const [deleting, setDeleting] = useState<Client | null>(null)

  const clientsQuery = useQuery({
    queryKey: queryKeys.clients.list({ page, limit: PAGE_SIZE, search: appliedSearch || undefined }),
    queryFn: ({ signal }) =>
      api.listClients({ page, limit: PAGE_SIZE, search: appliedSearch || undefined }, { signal }),
  })

  const clients = clientsQuery.data?.items ?? []
  const meta = clientsQuery.data?.meta
  const { clientId } = useParams()
  // Large screens partition: open the first client by default.
  useEffect(() => {
    if (!clientId && clients.length > 0 && window.matchMedia?.('(min-width: 1024px)').matches) {
      navigate(`/clients/${clients[0].id}`, { replace: true })
    }
  }, [clientId, clients, navigate])

  const closeForm = () => {
    setEditing(null)
    setCreateOpen(false)
  }

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      await api.deleteClient(deleting.id)
      await queryClient.invalidateQueries({ queryKey: queryKeys.clients.all })
      toast.success(`Client ${deleting.name} deleted`)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not delete the client.')
    } finally {
      setDeleting(null)
    }
  }

  return (
    <div className="grid gap-3 [&>*]:min-w-0">
      <section aria-label="Clients register" className="rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
        {!clientsQuery.isPending && !clientsQuery.error && (
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 border-b border-border pb-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Register</p>
              <h2 className="mt-2 font-display text-xl font-bold tracking-tight">
                All clients
                {meta && <span className="ml-2 font-mono text-sm font-normal text-muted-foreground">{formatIndianCount(meta.total)} total</span>}
              </h2>
            </div>
            <p className="hidden pt-6 text-xs text-muted-foreground sm:block">Select a client to open their file</p>
          </div>
        )}
        {clientsQuery.isPending ? (
          <div aria-busy="true" className="grid gap-2 py-1">
            <span className="sr-only">Loading clients…</span>
            <Skeleton className="h-14 rounded-xl" /><Skeleton className="h-14 rounded-xl" /><Skeleton className="h-14 rounded-xl" />
          </div>
        ) : clientsQuery.error ? (
          <div role="alert" className="py-2">
            <p className="text-sm font-medium text-destructive">Couldn’t load clients. Please try again.</p>
            <Button type="button" variant="outline" size="sm" className="mt-2 rounded-xl" onClick={() => void clientsQuery.refetch()}>Retry</Button>
          </div>
        ) : clients.length === 0 ? (
          <div className="grid justify-items-center gap-2 px-3 py-10 text-center">
            <p className="text-sm font-medium">{appliedSearch ? `No clients match “${appliedSearch}”.` : 'No clients yet.'}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{appliedSearch ? 'Try a name, phone number or GSTIN.' : 'New clients you add will appear here. Use the New client button above.'}</p>
            {appliedSearch && <Button type="button" variant="outline" size="sm" className="mt-1 rounded-xl" onClick={() => navigate('/clients')}>Clear search</Button>}
          </div>
        ) : (
          <>
            <ul className="divide-y divide-border">
              {clients.map((client) => (
                <li key={client.id} className="flex min-w-0 items-center gap-1 py-1 transition-colors hover:bg-muted/40">
                  <button
                    type="button"
                    onClick={() => navigate(`/clients/${client.id}`)}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-1 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 font-display text-sm font-bold text-primary">
                      {initialsOf(client.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="min-w-0 truncate font-semibold">{client.name}</span>
                        {client.gstin && (
                          <span className="hidden shrink-0 rounded-md border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground min-[641px]:inline-block">
                            GSTIN {client.gstin}
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block truncate font-mono text-xs text-muted-foreground">
                        {client.phone ?? '—'} · {client.email ?? '—'}
                      </span>
                    </span>
                    <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground max-[640px]:hidden" />
                  </button>
                  <Button type="button" variant="ghost" size="sm" className="shrink-0 rounded-xl" aria-label={`Edit client ${client.name}`} onClick={() => setEditing(client)}>Edit</Button>
                  {role === 'OWNER' && (
                    <Button type="button" variant="outline" size="icon-lg" className="shrink-0 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive" aria-label={`Delete client ${client.name}`} title={`Delete ${client.name}`} onClick={() => setDeleting(client)}>
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            {meta && (
              <div className="mt-1 flex items-center justify-between border-t border-border pt-4">
                <Button type="button" variant="outline" size="sm" className="h-9 rounded-xl" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Previous</Button>
                <span className="font-mono text-xs text-muted-foreground">Page {formatIndianCount(meta.page)} of {formatIndianCount(meta.totalPages)}</span>
                <Button type="button" variant="outline" size="sm" className="h-9 rounded-xl" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
              </div>
            )}
          </>
        )}
      </section>

      <FormDialog
        key={editing?.id ?? 'create'}
        open={createOpen || editing !== null}
        onOpenChange={(open) => { if (!open) closeForm() }}
        size="sm"
        title={editing ? 'Edit client' : 'New client'}
        description={editing ? 'Update the client details.' : 'Add a client to the register.'}
      >
        <ClientForm initial={editing ?? undefined} onSaved={closeForm} onCancel={closeForm} />
      </FormDialog>

      <ConfirmDialog
        open={deleting !== null}
        title={deleting ? `Delete ${deleting.name}?` : ''}
        destructive
        description="This client will be removed from the register. Existing bookings and invoices are kept."
        confirmLabel="Delete client"
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
