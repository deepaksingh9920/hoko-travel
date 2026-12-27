import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import type { UseFormRegisterReturn } from 'react-hook-form'
import { Input } from '@/components/ui/input'

interface PasswordInputProps {
  id: string
  placeholder: string
  autoComplete: string
  registration: UseFormRegisterReturn
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

/** Password field with a show/hide toggle; the label lives in the surrounding Field. */
export function PasswordInput({ id, placeholder, autoComplete, registration, ...ariaProps }: PasswordInputProps) {
  const [visible, setVisible] = useState(false)
  const label = visible ? 'Hide password' : 'Show password'

  return (
    <div className="relative">
      <Input
        id={id}
        type={visible ? 'text' : 'password'}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className="h-11 w-full pr-11"
        aria-invalid={ariaProps['aria-invalid']}
        aria-describedby={ariaProps['aria-describedby']}
        {...registration}
      />
      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={() => setVisible((v) => !v)}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-muted-foreground transition-colors hover:text-foreground"
      >
        {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
      </button>
    </div>
  )
}
