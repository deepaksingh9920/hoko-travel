export interface ToastMessage {
  id: number;
  tone: 'success' | 'error' | 'info';
  text: string;
}

interface ToastBannerProps {
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}

export function ToastBanner({ toasts, onDismiss }: ToastBannerProps) {
  if (toasts.length === 0) {
    return null;
  }

  return (
    <div className="no-print fixed right-4 bottom-20 z-50 flex w-full max-w-sm flex-col gap-2 md:bottom-5">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={`animate-enter flex items-start justify-between gap-3 rounded-[14px] border px-4 py-3 text-[12.5px] font-semibold shadow-[var(--shadow-md)] backdrop-blur-[6px] ${
            toast.tone === 'success'
              ? 'border-border bg-surface text-success'
              : toast.tone === 'error'
                ? 'border-border bg-surface text-danger'
                : 'border-border bg-surface text-text'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <span
              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                toast.tone === 'success'
                  ? 'bg-success'
                  : toast.tone === 'error'
                    ? 'bg-danger'
                    : 'bg-primary'
              }`}
            />
            <span>{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="text-faint transition-colors hover:text-text"
            aria-label="Dismiss notification"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
