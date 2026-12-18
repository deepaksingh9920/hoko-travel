import { useNavigate } from 'react-router-dom'
import { BookingForm } from '../components/BookingForm'

/** Dedicated creation page: full form width for trip + traveller + service. */
export function BookingCreatePage() {
  const navigate = useNavigate()

  return (
    <div className="grid gap-3 [&>*]:min-w-0">
      <section aria-label="New booking" className="rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
        <div className="border-b border-border pb-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">New booking</p>
          <h1 className="mt-2 font-display text-xl font-bold tracking-tight">Create a booking</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Add the trip details, then save. You can add travellers, services and invoices after.</p>
        </div>
        <div className="mt-5">
          <BookingForm onCancel={() => navigate('/bookings')} />
        </div>
      </section>
    </div>
  )
}
