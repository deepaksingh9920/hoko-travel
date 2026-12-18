import { useEffect, useState } from 'react'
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
export function DateInput({ id, value, onChange, className, placeholder = 'DD/MM/YYYY', disabled }: DateInputProps) {
  const [text, setText] = useState(() => formatDateIN(value))
  const [error, setError] = useState<string | null>(null)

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
      <Input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder={placeholder}
        value={text}
        disabled={disabled}
        aria-invalid={error !== null || undefined}
        onChange={(e) => handleChange(e.target.value)}
        onBlur={() => {
          if (text && !parseDateIN(text) && !error) setError('Enter the full date as DD/MM/YYYY')
        }}
        className={cn('h-11 w-full', className)}
      />
      {error && (
        <span role="alert" className="text-xs font-normal text-destructive">
          {error}
        </span>
      )}
    </span>
  )
}
