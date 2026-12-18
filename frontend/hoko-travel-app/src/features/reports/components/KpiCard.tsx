import { cn } from '@/lib/utils'

export function KpiCard({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div>
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <p className={cn('mt-1 font-mono text-2xl font-bold tracking-tight', tone)}>{value}</p>
    </div>
  )
}
