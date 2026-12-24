import { useEffect, useState, type ReactNode } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DateInput } from '@/components/shared/DateInput'
import { Button } from '@/components/ui/button'
import { SERVICE_FIELDS, SERVICE_TYPE_LABELS, SERVICE_TYPES } from '@/features/bookings/data/service-details'
import type { PaxType, ServiceType } from '@/features/bookings/types'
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

const PAX_KINDS: Record<string, { label: string; paxTypes: readonly PaxType[] }> = {
  adults: { label: 'Adults', paxTypes: ['ADULT'] },
  children: { label: 'Children', paxTypes: ['CHILD_WITH_BED', 'CHILD_WITHOUT_BED'] },
  infants: { label: 'Infants', paxTypes: ['INFANT'] },
}

type PaxKind = keyof typeof PAX_KINDS

function countOfKind(travellers: TravellerDraft[], kind: PaxKind): number {
  const types = PAX_KINDS[kind].paxTypes
  return travellers.filter((t) => types.includes(t.paxType)).length
}

/** Number input that keeps its own text so clearing to retype does not wipe travellers. */
function PaxCountInput({ id, value, onCommit }: { id: string; value: number; onCommit: (n: number) => void }) {
  const [text, setText] = useState(String(value))
  useEffect(() => { setText(String(value)) }, [value])
  return (
    <Input
      id={id}
      type="number"
      min={0}
      max={30}
      inputMode="numeric"
      className="h-11 w-full font-mono"
      value={text}
      onChange={(e) => {
        setText(e.target.value)
        if (e.target.value === '') return
        const n = Number(e.target.value)
        if (!Number.isNaN(n)) onCommit(Math.max(0, Math.min(30, n)))
      }}
    />
  )
}

/** Adult / child / infant counts asked during booking creation; each unit adds a traveller row. */
function PaxCounts({ travellers, onChange }: { travellers: TravellerDraft[]; onChange: (next: TravellerDraft[]) => void }) {
  const setCount = (kind: PaxKind, wanted: number) => {
    const types = PAX_KINDS[kind].paxTypes
    const current = travellers.filter((t) => types.includes(t.paxType))
    if (wanted > current.length) {
      const added = Array.from({ length: wanted - current.length }, () => ({
        ...emptyTraveller(),
        paxType: types[0],
      }))
      onChange([...travellers, ...added])
      return
    }
    let toRemove = current.length - wanted
    if (toRemove <= 0) return
    const drop = new Set<number>()
    for (let i = travellers.length - 1; i >= 0 && toRemove > 0; i -= 1) {
      if (types.includes(travellers[i].paxType)) { drop.add(i); toRemove -= 1 }
    }
    onChange(travellers.filter((_, i) => !drop.has(i)))
  }

  return (
    <div className="grid gap-3 rounded-xl border border-border bg-muted/30 p-4 sm:grid-cols-3">
      {(Object.keys(PAX_KINDS) as PaxKind[]).map((kind) => (
        <Field key={kind} label={PAX_KINDS[kind].label} htmlFor={`bkx-pax-${kind}`}>
          <PaxCountInput id={`bkx-pax-${kind}`} value={countOfKind(travellers, kind)} onCommit={(n) => setCount(kind, n)} />
        </Field>
      ))}
    </div>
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
        note="Set the passenger mix, then fill in each traveller. You can also add more after the booking is created."
        action={<Button type="button" variant="outline" size="sm" className="h-9 rounded-xl" onClick={() => onChange({ ...values, travellers: [...values.travellers, emptyTraveller()] })}><Plus className="size-4" aria-hidden="true" />Add traveller</Button>}
      >
        <PaxCounts travellers={values.travellers} onChange={(next) => onChange({ ...values, travellers: next })} />
        {values.travellers.length === 0 ? (
          <p className="text-sm text-muted-foreground">No travellers added.</p>
        ) : values.travellers.map((t, i) => (
          <div key={i} className="grid gap-4 rounded-xl border border-border p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Traveller {i + 1}</p>
              <RemoveBtn label={`Remove traveller ${i + 1}`} onClick={() => onChange({ ...values, travellers: values.travellers.filter((_, idx) => idx !== i) })} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" htmlFor={`bkx-trav-name-${i}`}><Input id={`bkx-trav-name-${i}`} placeholder="Traveller name" className="h-11 w-full" value={t.name} onChange={(e) => setTraveller(i, { name: e.target.value })} /></Field>
              <Field label="Pax type" htmlFor={`bkx-trav-pax-${i}`}>
                <Select value={t.paxType} onValueChange={(v) => setTraveller(i, { paxType: v as PaxType })}>
                  <SelectTrigger id={`bkx-trav-pax-${i}`} className="h-11 w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(PAX_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Passport number" htmlFor={`bkx-trav-passport-${i}`}><Input id={`bkx-trav-passport-${i}`} placeholder="Passport number" className="h-11 w-full font-mono" value={t.passportNo} onChange={(e) => setTraveller(i, { passportNo: e.target.value })} /></Field>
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
              <div className="sm:col-span-2">
                <Field label="Description" htmlFor={`bkx-svc-desc-${i}`}>
                  <Input id={`bkx-svc-desc-${i}`} placeholder="Service description" className="h-11 w-full" value={svc.description} onChange={(e) => setService(i, { description: e.target.value })} />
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
