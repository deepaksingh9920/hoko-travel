import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field } from '@/pages/fields'

interface EmailVerificationCardProps {
  token: string
  onTokenChange: (value: string) => void
  devToken: string | null
  devOtp?: string | null
  busy: boolean
  onSend: () => void
  onConfirm: () => void
}

const card = 'rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4'

export function EmailVerificationCard({ token, onTokenChange, devToken, devOtp, busy, onSend, onConfirm }: EmailVerificationCardProps) {
  return (
    <section aria-label="Email verification" className={card}>
      <div className="border-b border-border pb-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Security</p>
        <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Verify your email</h2>
        <p className="mt-2 text-sm text-muted-foreground">Confirm your email address using the link in your email or by entering the 8-digit OTP code.</p>
      </div>

      <div className="mt-5 grid gap-4">
        <div>
          <Button type="button" variant="outline" className="rounded-xl" onClick={onSend}>
            Send verification email
          </Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <Field label="8-digit OTP or verification token" htmlFor="verify-token-input">
            <Input id="verify-token-input" value={token} onChange={(e) => onTokenChange(e.target.value)} placeholder="8-digit code or verification token" className="h-11 w-full font-mono" />
          </Field>
          <Button type="button" size="lg" className="h-11 rounded-xl px-6" disabled={busy || !token.trim()} onClick={onConfirm}>
            {busy ? 'Confirming…' : 'Confirm email'}
          </Button>
        </div>
      </div>
      {devOtp && <p className="mt-3 break-all font-mono text-xs text-muted-foreground">Development OTP: {devOtp}</p>}
      {devToken && <p className="mt-1 break-all font-mono text-xs text-muted-foreground">Development token: {devToken}</p>}
    </section>
  )
}
