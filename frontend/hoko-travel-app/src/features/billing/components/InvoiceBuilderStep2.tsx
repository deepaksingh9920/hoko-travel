import type { Control, FieldArrayWithId, FieldErrors, UseFieldArrayAppend, UseFieldArrayRemove, UseFormRegister } from 'react-hook-form'
import { Input } from '@/components/ui/input'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FormSelect } from '@/components/shared/FormSelect'
import type { InvoiceFormInput, InvoiceFormValues } from '@/features/billing/data/builder-schema'
import { Field } from '@/pages/fields'
import { BuilderTotals } from './BuilderTotals'
import { InvoiceLineRow } from './InvoiceLineRow'
import { InvoiceSchedulesEditor } from './InvoiceSchedulesEditor'

type Props = {
  register: UseFormRegister<InvoiceFormInput>
  control: Control<InvoiceFormInput>
  errors: FieldErrors<InvoiceFormInput>
  fields: FieldArrayWithId<InvoiceFormInput, 'lines', 'id'>[]
  append: UseFieldArrayAppend<InvoiceFormInput, 'lines'>
  remove: UseFieldArrayRemove
  schedules: { fields: FieldArrayWithId<InvoiceFormInput, 'schedules', 'id'>[]; register: UseFormRegister<InvoiceFormInput>; errors: FieldErrors<InvoiceFormInput>['schedules']; append: UseFieldArrayAppend<InvoiceFormInput, 'schedules'>; remove: UseFieldArrayRemove }
  watched: Partial<InvoiceFormValues>
  businessStateCode?: string | null
  roundOffEnabled: boolean
  canPull: boolean
  onPullLines: () => void
}

export function InvoiceBuilderStep2({ register, control, errors, fields, append, remove, schedules, watched, businessStateCode, roundOffEnabled, canPull, onPullLines }: Props) {
  return (
    <>
      <div className="grid gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Lines</h3>
            <p className="mt-1 text-xs text-muted-foreground">Add one or more service lines for this invoice.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canPull && (
              <Button type="button" variant="outline" size="sm" className="h-9 rounded-xl" onClick={onPullLines}>
                Pull lines from booking
              </Button>
            )}
            <Button type="button" variant="outline" size="sm" className="h-9 rounded-xl" onClick={() => append({ serviceId: '', description: '', hsnSac: '', quantity: 1, rateRupees: '', discountRupees: '', gstTreatment: 'TAXABLE', gstRate: 1800 })}>
              <Plus className="size-4" aria-hidden="true" /> Add line
            </Button>
          </div>
        </div>
        <div className="grid gap-3">
          {fields.map((field, i) => (
            <InvoiceLineRow key={field.id} index={i} register={register} control={control} errors={errors.lines?.[i]} onRemove={() => remove(i)} canRemove={fields.length > 1} />
          ))}
        </div>
      </div>

      <div className="grid gap-4 border-t border-border pt-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Payment schedules</h3>
            <p className="mt-1 text-xs text-muted-foreground">Optional. Split the total into scheduled payments.</p>
          </div>
          <Button type="button" variant="outline" size="sm" className="h-9 rounded-xl" onClick={() => schedules.append({ label: `Installment ${schedules.fields.length + 1}`, dueDate: '', amountRupees: '' })}>
            <Plus className="size-4" aria-hidden="true" /> Add schedule
          </Button>
        </div>
        <InvoiceSchedulesEditor fields={schedules.fields} register={schedules.register} errors={schedules.errors} remove={schedules.remove} />
      </div>

      <div className="grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
        <Field label="Notes" htmlFor="inv-notes"><Input id="inv-notes" className="h-11 w-full" {...register('notes')} /></Field>
        <Field label="TCS %" htmlFor="inv-tcs" error={errors.tcsPercent?.message}><Input id="inv-tcs" inputMode="decimal" placeholder="0" className="h-11 w-full font-mono" {...register('tcsPercent')} /></Field>
        <Field label="TCS base" htmlFor="inv-tcs-mode">
          <FormSelect name="tcsBaseMode" control={control} id="inv-tcs-mode" options={[{ value: 'TAXABLE_PLUS_PASS_THROUGH', label: 'Taxable + pass-through' }, { value: 'TAXABLE_ONLY', label: 'Taxable only' }, { value: 'GROSS_TOTAL', label: 'Gross total' }]} />
        </Field>
      </div>

      <BuilderTotals values={watched} businessStateCode={businessStateCode} roundOffEnabled={roundOffEnabled} />
    </>
  )
}
