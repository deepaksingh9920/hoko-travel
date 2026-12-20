import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { CreditCard, FileText, Plane, UserRound, type LucideIcon } from 'lucide-react'

const ACTIONS: Array<{ label: string; to: string; icon: LucideIcon }> = [
  { label: 'New booking', to: '/bookings?new=1', icon: Plane },
  { label: 'New invoice', to: '/invoices?new=1', icon: FileText },
  { label: 'Record payment', to: '/payments?new=1', icon: CreditCard },
  { label: 'New client', to: '/clients?new=1', icon: UserRound },
]

export function QuickActions() {
  return (
    <Card role="region" aria-label="Quick actions" className="gap-0 rounded-2xl px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Shortcuts</p>
      <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Quick actions</h2>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {ACTIONS.map((action) => (
          <Button key={action.to} asChild variant="outline" className="h-11 justify-start rounded-xl px-3 text-sm font-medium text-foreground">
            <Link to={action.to}>
              <action.icon aria-hidden="true" className="size-4 text-muted-foreground" />
              {action.label}
            </Link>
          </Button>
        ))}
      </div>
    </Card>
  )
}
