import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { MoneyStatus } from '@/features/dashboard/data/types'

const DOT: Record<MoneyStatus, string> = {
  due: 'bg-amber-600',
  overdue: 'bg-destructive',
  settled: 'bg-[var(--success)]',
  visa: 'bg-primary',
}

const TEXT: Record<MoneyStatus, string> = {
  due: 'text-amber-700 dark:text-amber-400',
  overdue: 'text-destructive',
  settled: 'text-[var(--success)]',
  visa: 'text-primary',
}

export function MoneyBadge({ status, children }: { status: MoneyStatus; children: ReactNode }) {
  return (
    <Badge
      variant="secondary"
      className={cn('font-mono text-[11px] font-semibold uppercase', TEXT[status])}
    >
      <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', DOT[status])} />
      {children}
    </Badge>
  )
}
