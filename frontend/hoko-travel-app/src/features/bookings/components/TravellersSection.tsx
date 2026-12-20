import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ApiError, api } from '@/lib/api'
import { formatDate, maskPassport } from '@/lib/format'
import { queryKeys } from '@/lib/query-keys'
import type { Traveller } from '@/features/bookings/types'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { PAX_LABELS, TravellerForm } from './TravellerForm'

function expiryWarning(expiry: string | null): string | null {
  if (!expiry) return null
  const days = Math.floor((new Date(expiry).getTime() - Date.now()) / 86_400_000)
  if (days < 0) return 'Expired'
  if (days <= 45) return `Expires in ${days}d`
  return null
}

export function TravellersSection({
  bookingId,
  travellers,
}: {
  bookingId: string
  travellers: Traveller[]
}) {
  const queryClient = useQueryClient()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Traveller | null>(null)
  const [removing, setRemoving] = useState<Traveller | null>(null)

  const closeForm = () => {
    setFormOpen(false)
    setEditing(null)
  }

  const confirmRemove = async () => {
    if (!removing) return
    try {
      await api.removeTraveller(bookingId, removing.id)
      await queryClient.invalidateQueries({ queryKey: queryKeys.bookings.detail(bookingId) })
      toast.success('Traveller removed')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not remove the traveller.')
    } finally {
      setRemoving(null)
    }
  }

  return (
    <section aria-label="Travellers" className="rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">People</p>
          <h2 className="mt-2 font-display text-xl font-bold tracking-tight">
            Travellers <span className="font-mono text-sm font-normal text-muted-foreground">({travellers.length})</span>
          </h2>
        </div>
        <Button size="sm" variant={formOpen ? 'outline' : 'default'} className={formOpen ? 'h-9 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive' : 'h-9 rounded-xl'} onClick={() => (formOpen ? closeForm() : (setEditing(null), setFormOpen(true)))}>
          {formOpen ? 'Cancel' : 'Add traveller'}
        </Button>
      </div>

      {formOpen && (
        <TravellerForm bookingId={bookingId} editing={editing} onDone={closeForm} onCancel={closeForm} />
      )}

      {travellers.length === 0 && !formOpen ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No travellers yet.</p>
      ) : (
        <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Travellers table">
          <Table className="min-w-[620px] text-sm">
            <TableHeader>
              <TableRow className="text-xs font-medium text-muted-foreground hover:bg-transparent">
                <TableHead className="whitespace-nowrap font-semibold">Name</TableHead>
                <TableHead className="whitespace-nowrap font-semibold">Pax</TableHead>
                <TableHead className="whitespace-nowrap font-semibold">Date of birth</TableHead>
                <TableHead className="whitespace-nowrap font-semibold">Passport no.</TableHead>
                <TableHead className="whitespace-nowrap font-semibold">Passport expiry</TableHead>
                <TableHead className="text-right font-semibold"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {travellers.map((traveller) => {
                const warning = expiryWarning(traveller.passportExpiry)
                return (
                  <TableRow key={traveller.id} className="border-b border-border last:border-b-0 hover:bg-transparent">
                    <TableCell className="py-2.5 font-medium">{traveller.name}</TableCell>
                    <TableCell className="py-2.5 text-muted-foreground">{PAX_LABELS[traveller.paxType]}</TableCell>
                    <TableCell className="py-2.5 font-mono text-xs">{formatDate(traveller.dateOfBirth)}</TableCell>
                    <TableCell className="py-2.5 font-mono text-xs">{maskPassport(traveller.passportNo)}</TableCell>
                    <TableCell className="py-2.5 font-mono text-xs">
                      {formatDate(traveller.passportExpiry)}
                      {warning && (
                        <span
                          className={`ml-1.5 font-mono text-[11px] font-bold uppercase ${
                            warning === 'Expired' ? 'text-destructive' : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {warning}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="py-2.5 text-right">
                      <span className="flex justify-end gap-1">
                        <Button
                          type="button" variant="ghost" size="sm" className="rounded-xl"
                          aria-label={`Edit traveller ${traveller.name}`}
                          onClick={() => { setEditing(traveller); setFormOpen(true) }}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button" variant="outline" size="sm" className="rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                          aria-label={`Remove ${traveller.name}`}
                          onClick={() => setRemoving(traveller)}
                        >
                          Remove
                        </Button>
                      </span>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <ConfirmDialog
        open={removing !== null}
        title={removing ? `Remove ${removing.name}?` : ''}
        destructive
        description="This traveller will be removed from the booking. This cannot be undone."
        confirmLabel="Remove traveller"
        onConfirm={confirmRemove}
        onCancel={() => setRemoving(null)}
      />
    </section>
  )
}
