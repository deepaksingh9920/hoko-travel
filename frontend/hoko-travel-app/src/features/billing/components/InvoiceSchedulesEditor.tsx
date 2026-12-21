import type { FieldArrayWithId, FieldErrors, UseFieldArrayRemove, UseFormRegister } from 'react-hook-form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import type { InvoiceFormInput } from '@/features/billing/data/builder-schema'
import { Field } from '@/pages/fields'

interface Props {
  fields: FieldArrayWithId<InvoiceFormInput, 'schedules', 'id'>[]
  register: UseFormRegister<InvoiceFormInput>
  errors?: FieldErrors<InvoiceFormInput>['schedules']
  remove: UseFieldArrayRemove
}

export function InvoiceSchedulesEditor({ fields, register, errors, remove }: Props) {
  if (fields.length === 0) {
    return <p className="text-sm text-muted-foreground">No payment schedules added.</p>
  }

  const errText = (i: number, key: 'label' | 'dueDate' | 'amountRupees'): string | undefined => {
    const row = errors?.[i] as Partial<Record<typeof key, { message?: string }>> | undefined
    return row?.[key]?.message
  }

  return (
    <div className="grid gap-3">
      {fields.map((field, i) => (
        <div key={field.id} className="grid gap-4 rounded-xl border border-border p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Schedule {i + 1}</p>
            <Button type="button" variant="outline" size="sm" className="rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive" aria-label={`Remove schedule ${i + 1}`} onClick={() => remove(i)}>
              Remove
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Label" htmlFor={`sch-${i}-label`} error={errText(i, 'label')}>
              <Input id={`sch-${i}-label`} placeholder="Schedule label" className="h-11 w-full" {...register(`schedules.${i}.label`)} />
            </Field>
            <Field label="Due date" htmlFor={`sch-${i}-due`} error={errText(i, 'dueDate')}>
              <Input id={`sch-${i}-due`} type="date" className="h-11 w-full font-mono" {...register(`schedules.${i}.dueDate`)} />
            </Field>
            <Field label="Amount (₹)" htmlFor={`sch-${i}-amount`} error={errText(i, 'amountRupees')}>
              <Input id={`sch-${i}-amount`} inputMode="decimal" placeholder="0.00" className="h-11 w-full font-mono" {...register(`schedules.${i}.amountRupees`)} />
            </Field>
          </div>
        </div>
      ))}
    </div>
  )
}
