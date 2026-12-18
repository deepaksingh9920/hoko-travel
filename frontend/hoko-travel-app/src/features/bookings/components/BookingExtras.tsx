import type { ReactNode } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DateInput } from '@/components/shared/DateInput'
import { Button } from '@/components/ui/button'
import { SERVICE_FIELDS, SERVICE_TYPE_LABELS, SERVICE_TYPES } from '@/features/bookings/data/service-details'
import type { PaxType, ServiceScope, ServiceType } from '@/features/bookings/types'
import { Field } from '@/pages/fields'
import { PAX_LABELS } from './TravellerForm'
import { emptyService, emptyTraveller, type BookingExtrasValues, type ServiceDraft, type TravellerDraft } from './booking-extras'

export { EMPTY_BOOKING_EXTRAS, submitBookingExtras } from './booking-extras'
export type { BookingExtrasValues } from './booking-extras'

function Section({ title, note, action, children }: { title: string; note: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{note}</p>
        </div>
        {action}
      </div>
      {children}
    </div>
  )
}

function RemoveBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button type="button" variant="outline" size="sm" className="rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={onClick} aria-label={label}>
      <Trash2 className="size-4" aria-hidden="true" /> Remove
    </Button>
  )
}

/** Optional travellers + services captured during booking creation. */
export function BookingExtras({ values, onChange }: { values: BookingExtrasValues; onChange: (v: BookingExtrasValues) => void }) {
  const setTraveller = (i: number, patch: Partial<TravellerDraft>) => {
    const travellers = values.travellers.map((t, idx) => (idx === i ? { ...t, ...patch } : t))
    onChange({ ...values, travellers })
  }
  const setService = (i: number, patch: Partial<ServiceDraft>) => {
    const services = values.services.map((s, idx) => (idx === i ? { ...s, ...patch } : s))
    onChange({ ...values, services })
  }

  return (
    <div className="grid gap-6">
      <Section
        title="Travellers"
        note="Optional. Add as many as you need now, or add more after the booking is created."
        action={<Button type="button" variant="outline" size="sm" className="h-9 rounded-xl" onClick={() => onChange({ ...values, travellers: [...values.travellers, emptyTraveller()] })}><Plus className="size-4" aria-hidden="true" />Add traveller</Button>}
      >
        {values.travellers.length === 0 ? (
          <p className="text-sm text-muted-foreground">No travellers added.</p>
        ) : values.travellers.map((t, i) => (
          <div key={i} className="grid gap-4 rounded-xl border border-border p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Traveller {i + 1}</p>
              <RemoveBtn label={`Remove traveller ${i + 1}`} onClick={() => onChange({ ...values, travellers: values.travellers.filter((_, idx) => idx !== i) })} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" htmlFor={`bkx-trav-name-${i}`}>
                <Input id={`bkx-trav-name-${i}`} placeholder="Traveller full name" className="h-11 w-full" value={t.name} onChange={(e) => setTraveller(i, { name: e.target.value })} />
              </Field>
              <Field label="Pax type" htmlFor={`bkx-trav-pax-${i}`}>
                <Select value={t.paxType} onValueChange={(v) => setTraveller(i, { paxType: v as PaxType })}>
                  <SelectTrigger id={`bkx-trav-pax-${i}`} className="h-11 w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(PAX_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Passport number" htmlFor={`bkx-trav-passport-${i}`}>
                <Input id={`bkx-trav-passport-${i}`} placeholder="e.g. P1234567" className="h-11 w-full font-mono" value={t.passportNo} onChange={(e) => setTraveller(i, { passportNo: e.target.value })} />
              </Field>
              <div className="grid grid-cols-2 gap-4 sm:col-span-2">
                <Field label="Date of birth" htmlFor={`bkx-trav-dob-${i}`}><DateInput id={`bkx-trav-dob-${i}`} value={t.dateOfBirth} onChange={(v) => setTraveller(i, { dateOfBirth: v })} className="h-11 font-mono" /></Field>
                <Field label="Passport expiry" htmlFor={`bkx-trav-expiry-${i}`}><DateInput id={`bkx-trav-expiry-${i}`} value={t.passportExpiry} onChange={(v) => setTraveller(i, { passportExpiry: v })} className="h-11 font-mono" /></Field>
              </div>
            </div>
          </div>
        ))}
      </Section>

      <div className="border-t border-border" />

      <Section
        title="Services"
        note="Optional. Add as many as you need now, or add more from the booking."
        action={<Button type="button" variant="outline" size="sm" className="h-9 rounded-xl" onClick={() => onChange({ ...values, services: [...values.services, emptyService()] })}><Plus className="size-4" aria-hidden="true" />Add service</Button>}
      >
        {values.services.length === 0 ? (
          <p className="text-sm text-muted-foreground">No services added.</p>
        ) : values.services.map((svc, i) => (
          <div key={i} className="grid gap-4 rounded-xl border border-border p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Service {i + 1}</p>
              <RemoveBtn label={`Remove service ${i + 1}`} onClick={() => onChange({ ...values, services: values.services.filter((_, idx) => idx !== i) })} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Service type" htmlFor={`bkx-svc-type-${i}`}>
                <Select value={svc.serviceType} onValueChange={(v) => setService(i, { serviceType: v as ServiceType, details: {} })}>
                  <SelectTrigger id={`bkx-svc-type-${i}`} className="h-11 w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>{SERVICE_TYPES.map((t) => <SelectItem key={t} value={t}>{SERVICE_TYPE_LABELS[t]}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Scope" htmlFor={`bkx-svc-scope-${i}`}>
                <Select value={svc.scope} onValueChange={(v) => setService(i, { scope: v as ServiceScope })}>
                  <SelectTrigger id={`bkx-svc-scope-${i}`} className="h-11 w-full"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="INTERNATIONAL">International</SelectItem><SelectItem value="DOMESTIC">Domestic</SelectItem></SelectContent>
                </Select>
              </Field>
              <div className="sm:col-span-2">
                <Field label="Description" htmlFor={`bkx-svc-desc-${i}`}>
                  <Input id={`bkx-svc-desc-${i}`} placeholder="e.g. Mumbai → Singapore return flights" className="h-11 w-full" value={svc.description} onChange={(e) => setService(i, { description: e.target.value })} />
                </Field>
              </div>
              {SERVICE_FIELDS[svc.serviceType].map((field) => (
                <Field key={field.key} label={`${field.label}${field.required ? ' *' : ''}`} htmlFor={`bkx-svc-${field.key}-${i}`}>
                  {field.options ? (
                    <Select value={svc.details[field.key] ?? ''} onValueChange={(v) => setService(i, { details: { ...svc.details, [field.key]: v } })}>
                      <SelectTrigger id={`bkx-svc-${field.key}-${i}`} className="h-11 w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>{field.options.map((o) => <SelectItem key={o} value={o}>{o.charAt(0) + o.slice(1).toLowerCase()}</SelectItem>)}</SelectContent>
                    </Select>
                  ) : (
                    <Input id={`bkx-svc-${field.key}-${i}`} type={field.type === 'int' ? 'number' : field.type} inputMode={field.type === 'int' ? 'numeric' : undefined} className="h-11 w-full font-mono" value={svc.details[field.key] ?? ''} onChange={(e) => setService(i, { details: { ...svc.details, [field.key]: e.target.value } })} />
                  )}
                </Field>
              ))}
            </div>
          </div>
        ))}
      </Section>
    </div>
  )
}
