import { Link, useNavigate } from 'react-router-dom'
import { Plane } from 'lucide-react'
import { ThemeTools } from '@/app/ThemeTools'
import { Button } from '@/components/ui/button'

type LegalKind = 'privacy' | 'terms'

interface LegalCopy {
  title: string
  updated: string
  intro: string
  sections: Array<{ heading: string; body: string }>
}

const COPY: Record<LegalKind, LegalCopy> = {
  privacy: {
    title: 'Privacy',
    updated: 'Last updated 22 December 2026',
    intro:
      'This policy explains what Hoko Travel stores for your agency and how it is used. It is a plain-language summary for the people who run the workspace.',
    sections: [
      {
        heading: 'What we store',
        body: 'Your account details, your business profile, and the records you enter — clients, bookings, travellers, invoices, and payments. Customer data stays inside your workspace and is never shared with other agencies.',
      },
      {
        heading: 'Who can see it',
        body: 'Only members you invite to your workspace. Roles decide what each member can view or change, and every change is recorded in your workspace audit trail.',
      },
      {
        heading: 'What we do not do',
        body: 'We do not sell your data, do not use your client list for marketing, and do not send documents to anyone outside your workspace.',
      },
      {
        heading: 'Your controls',
        body: 'Owners can update business details in Settings, manage members in Team, and export or remove records at any time by contacting support.',
      },
    ],
  },
  terms: {
    title: 'Terms and conditions',
    updated: 'Last updated 22 December 2026',
    intro:
      'These terms apply when your agency uses Hoko Travel for bookings, invoicing, and collections.',
    sections: [
      {
        heading: 'Your account',
        body: 'You are responsible for the activity of members you invite and for keeping your sign-in details secure. One workspace belongs to one business.',
      },
      {
        heading: 'Free trial',
        body: 'New agencies start with a 15-day free trial. You can use the workspace normally during the trial, and billing starts only if you choose a plan afterwards.',
      },
      {
        heading: 'Your documents',
        body: 'Invoices, proformas, and receipts you issue remain your agency’s documents. You are responsible for the GST details, amounts, and terms you enter.',
      },
      {
        heading: 'Availability',
        body: 'We aim to keep the workspace available and your data accurate, but the service is provided as-is. Changes to these terms will be posted on this page.',
      },
    ],
  },
}

/** Public legal pages linked from the sign-in screen (Privacy / Terms and conditions). */
export function LegalPage({ kind }: { kind: LegalKind }) {
  const copy = COPY[kind]
  const navigate = useNavigate()

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-6 px-5 py-8 sm:px-8 sm:py-12">
        <header className="flex items-center justify-between gap-3">
          <Link to="/login" className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Plane className="size-5" />
            </span>
            <span className="leading-tight">
              <span className="block font-display text-lg font-bold tracking-tight">Hoko Travel</span>
              <span className="block font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Billing for Travel Agents</span>
            </span>
          </Link>
          <ThemeTools />
        </header>

        <article className="rounded-2xl border border-border bg-card px-5 py-6 sm:px-8 sm:py-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{copy.updated}</p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight">{copy.title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{copy.intro}</p>
          <div className="mt-6 grid gap-5">
            {copy.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-sm font-semibold">{section.heading}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{section.body}</p>
              </section>
            ))}
          </div>
        </article>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" className="rounded-xl" onClick={() => navigate('/login')}>
            Back to sign in
          </Button>
          <Link to={kind === 'privacy' ? '/terms' : '/privacy'} className="text-sm font-medium text-primary hover:underline">
            {kind === 'privacy' ? 'Terms and conditions' : 'Privacy'}
          </Link>
        </div>
      </div>
    </div>
  )
}
