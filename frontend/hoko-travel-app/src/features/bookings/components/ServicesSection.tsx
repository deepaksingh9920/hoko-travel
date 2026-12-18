import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ApiError, api } from '@/lib/api'
import {
  SERVICE_TYPES,
  SERVICE_TYPE_LABELS,
  serviceSummaryLine,
} from '@/features/bookings/data/service-details'
import { queryKeys } from '@/lib/query-keys'
import type { BookingServiceItem } from '@/features/bookings/types'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ServiceForm } from './ServiceForm'

export function ServicesSection({
  bookingId,
  services,
}: {
  bookingId: string
  services: BookingServiceItem[]
}) {
  const queryClient = useQueryClient()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<BookingServiceItem | null>(null)
  const [removing, setRemoving] = useState<BookingServiceItem | null>(null)

  const closeForm = () => {
    setFormOpen(false)
    setEditing(null)
  }

  const confirmDelete = async () => {
    if (!removing) return
    try {
      await api.deleteBookingService(bookingId, removing.id)
      await queryClient.invalidateQueries({ queryKey: queryKeys.bookings.detail(bookingId) })
      toast.success('Service deleted')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not delete the service.')
    } finally {
      setRemoving(null)
    }
  }

  return (
    <section aria-label="Services" className="rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Itinerary</p>
          <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Services</h2>
        </div>
        <Button size="sm" variant={formOpen ? 'outline' : 'default'} className={formOpen ? 'h-9 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive' : 'h-9 rounded-xl'} onClick={() => (formOpen ? closeForm() : (setEditing(null), setFormOpen(true)))}>
          {formOpen ? 'Cancel' : 'Add service'}
        </Button>
      </div>

      {formOpen && (
        <ServiceForm bookingId={bookingId} editing={editing} onDone={closeForm} onCancel={closeForm} />
      )}

      {services.length === 0 && !formOpen ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No services added yet.</p>
      ) : (
        <div className="mt-3 grid gap-4">
          {SERVICE_TYPES.map((type) => {
            const group = services.filter((s) => s.serviceType === type)
            if (group.length === 0) return null
            return (
              <div key={type}>
                <h3 className="font-display text-base font-bold tracking-tight">
                  {SERVICE_TYPE_LABELS[type]}
                </h3>
                <ul className="mt-1 divide-y divide-border">
                  {group.map((service) => {
                    const summary = serviceSummaryLine(service)
                    return (
                      <li key={service.id} className="flex flex-wrap items-center gap-3 py-2.5">
                        <span className="min-w-0 flex-1 basis-36">
                          <span className="block font-medium">{service.description}</span>
                          {summary && (
                            <span className="block text-xs text-muted-foreground">{summary}</span>
                          )}
                        </span>
                        <span className="font-mono text-[11px] font-medium text-muted-foreground">
                          {service.scope}
                        </span>
                        <span className="flex gap-1">
                          <Button
                            type="button" variant="ghost" size="sm" className="rounded-xl"
                            aria-label={`Edit service ${service.description}`}
                            onClick={() => { setEditing(service); setFormOpen(true) }}
                          >
                            Edit
                          </Button>
                          <Button
                            type="button" variant="outline" size="sm" className="rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                            aria-label={`Delete service ${service.description}`}
                            onClick={() => setRemoving(service)}
                          >
                            Delete
                          </Button>
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          })}
        </div>
      )}

      <ConfirmDialog
        open={removing !== null}
        title="Delete this service?"
        destructive
        description={
          removing
            ? `${SERVICE_TYPE_LABELS[removing.serviceType]} — ${removing.description}. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete service"
        onConfirm={confirmDelete}
        onCancel={() => setRemoving(null)}
      />
    </section>
  )
}
