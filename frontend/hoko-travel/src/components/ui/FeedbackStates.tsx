export function LoadingSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="skeleton-shimmer h-12 rounded-[var(--radius-ctrl)] border border-border"
        />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-[var(--radius-card)] border border-dashed border-border-strong bg-surface-2/60 p-8 text-center">
      <p className="font-display text-sm font-bold text-text">{title}</p>
      <p className="mt-1 text-xs text-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-ctrl)] border border-border bg-danger-soft px-4 py-3 text-xs font-semibold text-danger"
    >
      <span>{message}</span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="hk-btn hk-btn-sm hk-btn-outline"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function PaginationBar({
  page,
  totalPages,
  total,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (nextPage: number) => void;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-2/50 px-4 py-3 text-xs text-muted">
      <span>
        Page <strong className="num text-text">{page}</strong> of{' '}
        <strong className="num text-text">{totalPages}</strong> (
        <span className="num">{total}</span> records)
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="hk-btn hk-btn-sm hk-btn-outline"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="hk-btn hk-btn-sm hk-btn-outline"
        >
          Next
        </button>
      </div>
    </div>
  );
}
