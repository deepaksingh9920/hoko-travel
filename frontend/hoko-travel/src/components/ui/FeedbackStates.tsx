export function LoadingSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton-shimmer h-12 rounded-[var(--radius-ctrl)] border border-border" style={{ opacity: 1 - i * 0.08 }} />
      ))}
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-dashed border-border-strong bg-surface-2/40 px-6 py-10 text-center">
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 5v14M5 12h14" /></svg>
      </div>
      <p className="font-display text-[15px] font-bold tracking-[-0.01em] text-text">{title}</p>
      <p className="mx-auto mt-1.5 max-w-sm text-xs leading-5 text-muted">{description}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-danger/15 bg-danger-soft px-4 py-3 text-xs font-semibold text-danger">
      <div className="flex items-center gap-2.5">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-danger/10">
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
        </span>
        <span>{message}</span>
      </div>
      {onRetry && <button type="button" onClick={onRetry} className="hk-btn hk-btn-sm hk-btn-outline">Retry</button>}
    </div>
  );
}

export function PaginationBar({ page, totalPages, total, onPageChange }: { page: number; totalPages: number; total: number; onPageChange: (nextPage: number) => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-2/40 px-4 py-3 text-xs text-muted">
      <span>Page <strong className="num text-text">{page}</strong> of <strong className="num text-text">{totalPages}</strong> <span className="text-faint">·</span> <span className="num">{total}</span> records</span>
      <div className="flex gap-2">
        <button type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)} className="hk-btn hk-btn-sm hk-btn-outline">Previous</button>
        <button type="button" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} className="hk-btn hk-btn-sm hk-btn-outline">Next</button>
      </div>
    </div>
  );
}
