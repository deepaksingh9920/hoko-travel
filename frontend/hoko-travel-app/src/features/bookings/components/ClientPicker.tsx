import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ApiError, api } from '@/lib/api'
import { queryKeys } from '@/lib/query-keys'
import type { Client } from '@/features/bookings/types'
import { Search, UserRound } from 'lucide-react'
import { Field } from '@/pages/fields'

interface ClientPickerProps {
  value: string
  onChange: (clientId: string) => void
  inputId: string
}

export function ClientPicker({ value, onChange, inputId }: ClientPickerProps) {
  const [search, setSearch] = useState('')
  const [picking, setPicking] = useState(!value)
  const [showQuick, setShowQuick] = useState(false)
  const [quickName, setQuickName] = useState('')
  const [quickPhone, setQuickPhone] = useState('')
  const [quickError, setQuickError] = useState<string | null>(null)
  const [quickBusy, setQuickBusy] = useState(false)
  const [createdClient, setCreatedClient] = useState<Client | null>(null)

  const clientsQuery = useQuery({
    queryKey: queryKeys.clients.list({ search: search || undefined, page: 1, limit: search ? 20 : 50 }),
    queryFn: ({ signal }) =>
      api.listClients({ search: search || undefined, page: 1, limit: search ? 20 : 50 }, { signal }),
  })
  const bookingsQuery = useQuery({
    queryKey: ['bookings', 'picker-frequency'],
    queryFn: ({ signal }) => api.listBookings({ page: 1, limit: 100 }, { signal }),
    enabled: !search,
    staleTime: 60_000,
  })
  const frequentIds = (() => {
    const counts = new Map<string, number>()
    for (const b of bookingsQuery.data?.items ?? []) counts.set(b.clientId, (counts.get(b.clientId) ?? 0) + 1)
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id)
  })()
  const allClients = clientsQuery.data?.items ?? []
  const base = search
    ? allClients
    : (frequentIds.map((id) => allClients.find((c) => c.id === id)).filter(Boolean) as Client[]).concat(
        allClients.filter((c) => !frequentIds.includes(c.id)),
      ).slice(0, 3)
  const options = [
    ...(createdClient && !base.some((c) => c.id === createdClient.id) ? [createdClient] : []),
    ...base,
  ]

  const createQuickClient = async () => {
    setQuickError(null)
    if (!quickName.trim()) {
      setQuickError('Enter the client name')
      return
    }
    setQuickBusy(true)
    try {
      const client = await api.createClient({
        name: quickName.trim(),
        ...(quickPhone.trim() ? { phone: quickPhone.trim() } : {}),
      })
      setCreatedClient(client)
      onChange(client.id)
      setPicking(false)
      setShowQuick(false)
      toast.success(`Client ${client.name} created`)
    } catch (err) {
      setQuickError(err instanceof ApiError ? err.message : 'Could not create the client.')
    } finally {
      setQuickBusy(false)
    }
  }

  const selected = options.find((c) => c.id === value)

  return (
    <div className="grid gap-2">
      {selected && !picking ? (
        <div className="flex items-center gap-3 rounded-xl border border-border px-3 py-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <UserRound className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{selected.name}</p>
            <p className="truncate font-mono text-xs text-muted-foreground">{selected.phone || 'No phone number'}</p>
          </div>
          <Button type="button" variant="ghost" size="sm" className="h-9 shrink-0 rounded-xl px-3" onClick={() => setPicking(true)}>
            Change
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-background">
          <div className="flex items-center gap-2 border-b border-border p-2">
            <div className="relative min-w-0 flex-1">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id={inputId}
                aria-label="Search clients"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or phone…"
                className="h-10 w-full pl-9"
                disabled={showQuick}
              />
            </div>
            <Button
              type="button"
              variant={showQuick ? 'secondary' : 'default'}
              size="sm"
              className="h-10 shrink-0 rounded-xl px-4"
              onClick={() => { setShowQuick((v) => !v); setQuickError(null) }}
            >
              {showQuick ? 'Back to search' : '+ New client'}
            </Button>
          </div>

          {showQuick ? (
            <div className="grid gap-3 p-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Client name *" htmlFor="quick-client-name">
                  <Input id="quick-client-name" placeholder="Full name" value={quickName} onChange={(e) => setQuickName(e.target.value)} className="h-11 w-full" />
                </Field>
                <Field label="Phone" htmlFor="quick-client-phone">
                  <Input id="quick-client-phone" type="tel" placeholder="e.g. 9876543210" value={quickPhone} onChange={(e) => setQuickPhone(e.target.value)} className="h-11 w-full font-mono" />
                </Field>
              </div>
              {quickError && <p role="alert" className="text-xs font-semibold text-destructive">{quickError}</p>}
              <div className="flex justify-end">
                <Button type="button" size="sm" className="h-9 rounded-xl px-4" disabled={quickBusy} onClick={() => void createQuickClient()}>
                  {quickBusy ? 'Creating…' : 'Create client'}
                </Button>
              </div>
            </div>
          ) : (
            <div>
              <ul role="listbox" aria-label="Clients" className="max-h-44 overflow-y-auto">
                {clientsQuery.isPending ? (
                  <li className="px-4 py-3 text-sm text-muted-foreground">Searching clients…</li>
                ) : options.length === 0 ? (
                  <li className="px-4 py-3 text-sm text-muted-foreground">{search ? 'No clients found for this search.' : 'No clients yet. Use “New client” to add one.'}</li>
                ) : (
                  options.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={c.id === value}
                        onClick={() => { onChange(c.id); setPicking(false) }}
                        className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                      >
                        <span className="min-w-0 truncate font-medium text-foreground">{c.name}</span>
                        {c.phone && <span className="shrink-0 font-mono text-xs text-muted-foreground">{c.phone}</span>}
                      </button>
                    </li>
                  ))
                )}
              </ul>
              {!search && options.length > 0 && (
                <p className="border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
                  Showing frequent clients. Search to find others.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
