import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'

export function InvoiceDetailSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-3">
      <span className="sr-only">Loading invoice…</span>
      <Skeleton className="h-36 rounded-2xl" />
      <Skeleton className="h-[480px] rounded-2xl" />
      <Skeleton className="h-48 rounded-2xl" />
    </div>
  )
}

export function InvoiceDetailError({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
    >
      <span>Couldn’t load this invoice. Please try again.</span>
      <Button type="button" variant="outline" size="sm" onClick={onRetry} className="shrink-0 rounded-xl">
        Retry
      </Button>
    </div>
  )
}
