import type { Control, FieldErrors, UseFormRegister } from 'react-hook-form'
import { useWatch } from 'react-hook-form'
import { Input } from '@/components/ui/input'
import { FormSelect } from '@/components/shared/FormSelect'
import { Button } from '@/components/ui/button'
import { GST_SLABS, type InvoiceFormInput } from '@/features/billing/data/builder-schema'
import { Field } from '@/pages/fields'

interface InvoiceLineRowProps {
  index: number
  register: UseFormRegister<InvoiceFormInput>
  control: Control<InvoiceFormInput>
  errors?: FieldErrors<InvoiceFormInput['lines'][number]>
  onRemove: () => void
  canRemove: boolean
}

export function InvoiceLineRow({ index, register, control, errors, onRemove, canRemove }: InvoiceLineRowProps) {
  const name = <K extends keyof InvoiceFormInput['lines'][number]>(field: K) =>
    `lines.${index}.${field}` as `lines.${number}.${K}`
  const passThrough = useWatch({ control, name: name('gstTreatment') }) === 'PASS_THROUGH'

  return (
    <div className="grid gap-4 rounded-xl border border-border p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Line {index + 1}</p>
        {canRemove && (
          <Button type="button" variant="outline" size="sm" className="rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive" aria-label={`Remove line ${index + 1}`} onClick={onRemove}>
            Remove
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Description *" htmlFor={`line-${index}-desc`} error={errors?.description?.message}>
          <Input id={`line-${index}-desc`} className="h-11 w-full" {...register(name('description'))} />
        </Field>
        <Field label="HSN/SAC" htmlFor={`line-${index}-hsn`}>
          <Input id={`line-${index}-hsn`} className="h-11 w-full font-mono" {...register(name('hsnSac'))} />
        </Field>
        <Field label="Rate (₹)" htmlFor={`line-${index}-rate`} error={errors?.rateRupees?.message}>
          <Input id={`line-${index}-rate`} inputMode="decimal" placeholder="0.00" className="h-11 w-full font-mono" {...register(name('rateRupees'))} />
        </Field>
        <Field label="Discount (₹)" htmlFor={`line-${index}-discount`} error={errors?.discountRupees?.message}>
          <Input id={`line-${index}-discount`} inputMode="decimal" placeholder="0.00" className="h-11 w-full font-mono" {...register(name('discountRupees'))} />
        </Field>
        <Field label="GST treatment" htmlFor={`line-${index}-treatment`}>
          <FormSelect name={name('gstTreatment')} control={control} id={`line-${index}-treatment`} options={[{ value: 'TAXABLE', label: 'Taxable' }, { value: 'PASS_THROUGH', label: 'Pass-through' }]} />
        </Field>
        {passThrough ? (
          <div>
            <p className="mb-1.5 text-[13px] font-medium leading-none text-foreground">GST rate</p>
            <p className="text-xs leading-relaxed text-muted-foreground">Not taxed by you — pass-through amounts carry no GST.</p>
          </div>
        ) : (
          <Field label="GST rate" htmlFor={`line-${index}-gst`}>
            <FormSelect name={name('gstRate')} control={control} id={`line-${index}-gst`} parse={Number} options={GST_SLABS.map((slab) => ({ value: String(slab.bps), label: slab.label }))} />
          </Field>
        )}
      </div>
    </div>
  )
}
