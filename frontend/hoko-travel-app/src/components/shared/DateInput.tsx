import { useEffect, useRef, useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { formatDateIN, parseDateIN } from '@/lib/format'
import { cn } from '@/lib/utils'

interface DateInputProps {
  id?: string
  /** ISO yyyy-mm-dd, or '' when empty. */
  value: string
  onChange: (iso: string) => void
  className?: string
  placeholder?: string
  disabled?: boolean
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

function progressive(digits: string): string {
  const d = digits.slice(0, 2)
  const m = digits.slice(2, 4)
  const y = digits.slice(4, 8)
  return [d, m, y].filter(Boolean).join('/')
}

/**
 * Day-first DD/MM/YYYY entry (product date spec): typing digits auto-formats
 * separators, bare DDMMYYYY is accepted, impossible dates are rejected inline.
 * Emits ISO yyyy-mm-dd via onChange only for complete valid dates ('' when cleared).
 */
export function DateInput({ id, value, onChange, className, placeholder = 'DD/MM/YYYY', disabled, ...ariaProps }: DateInputProps) {
  const [text, setText] = useState(() => formatDateIN(value))
  const [error, setError] = useState<string | null>(null)
  const pickerRef = useRef<HTMLInputElement>(null)
  const errorId = id ? `${id}-format-error` : undefined

  useEffect(() => {
    if (parseDateIN(text) !== value) setText(formatDateIN(value))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  const handleChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 8)
    setText(progressive(digits))
    if (digits.length === 0) {
      setError(null)
      onChange('')
    } else if (digits.length === 8) {
      const iso = parseDateIN(digits)
      if (iso) {
        setError(null)
        onChange(iso)
      } else {
        setError('Enter a real date as DD/MM/YYYY')
      }
    } else {
      setError(null)
    }
  }

  return (
    <span className="grid gap-1">
      <span className="relative block">
        <Input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder={placeholder}
          value={text}
          disabled={disabled}
          aria-invalid={error !== null || ariaProps['aria-invalid'] || undefined}
          aria-describedby={[ariaProps['aria-describedby'], error ? errorId : undefined].filter(Boolean).join(' ') || undefined}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={() => {
            if (text && !parseDateIN(text) && !error) setError('Enter the full date as DD/MM/YYYY')
          }}
          className={cn('h-11 w-full pr-10', className)}
        />
        <button
          type="button"
          aria-label="Open calendar"
          disabled={disabled}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground disabled:opacity-50"
          onClick={() => {
            const picker = pickerRef.current
            if (!picker) return
            if (typeof picker.showPicker === 'function') picker.showPicker()
            else { picker.focus(); picker.click() }
          }}
        >
          <CalendarDays className="size-4" aria-hidden="true" />
        </button>
        <input
          ref={pickerRef}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only absolute bottom-0 left-0 h-0 w-0 opacity-0"
          value={/^\d{4}-\d{2}-\d{2}$/.test(value) ? value : ''}
          onChange={(e) => {
            const iso = e.target.value
            if (!iso) { setError(null); setText(''); onChange(''); return }
            setError(null)
            setText(formatDateIN(iso))
            onChange(iso)
          }}
        />
      </span>
      {error && (
        <span id={errorId} role="alert" className="text-xs font-normal text-destructive">
          {error}
        </span>
      )}
    </span>
  )
}
