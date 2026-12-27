import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const EMPTY = '__empty__'

export interface FormSelectOption {
  value: string
  label: string
}

interface FormSelectProps<T extends FieldValues> {
  name: FieldPath<T>
  control: Control<T>
  id?: string
  options: FormSelectOption[]
  placeholder?: string
  /** When set, adds a first item representing the empty '' value (Radix forbids empty values). */
  emptyLabel?: string
  /** Transform the string value before handing it to the form (e.g. Number for bps rates). */
  parse?: (value: string) => unknown
  /** Called with the raw string value ('' for the empty item) after selection. */
  onChanged?: (value: string) => void
  className?: string
  disabled?: boolean
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

export function FormSelect<T extends FieldValues>({
  name,
  control,
  id,
  options,
  placeholder,
  emptyLabel,
  parse,
  onChanged,
  className,
  disabled,
  ...ariaProps
}: FormSelectProps<T>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => {
        const current = field.value == null ? '' : String(field.value)
        return (
          <Select
            disabled={disabled}
            value={current === '' && emptyLabel ? EMPTY : current || undefined}
            onValueChange={(v) => {
              const raw = v === EMPTY ? '' : v
              field.onChange(parse ? parse(raw) : raw)
              onChanged?.(raw)
            }}
          >
            <SelectTrigger
              id={id}
              className={className ?? 'h-11 w-full'}
              disabled={disabled}
              aria-invalid={ariaProps['aria-invalid']}
              aria-describedby={ariaProps['aria-describedby']}
            >
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {emptyLabel && <SelectItem value={EMPTY}>{emptyLabel}</SelectItem>}
              {options.map((o) => (
                <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )
      }}
    />
  )
}
