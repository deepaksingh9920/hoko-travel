import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus, Search, X } from 'lucide-react'
import { NAV_ITEMS } from '@/lib/nav-items'
import { useSession } from '@/lib/session/session'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { ThemeTools } from './ThemeTools'

function pageTitle(pathname: string): string {
  if (pathname === '/search') return 'Search results'
  const match = NAV_ITEMS.filter(
    (i) => pathname === i.to || pathname.startsWith(`${i.to}/`),
  ).sort((a, b) => b.to.length - a.to.length)[0]
  return match?.label ?? 'Hoko Travel'
}

export function TopBar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { activeBusiness } = useSession()
  const inputRef = useRef<HTMLInputElement>(null)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (window.matchMedia?.('(max-width: 640px)').matches) setMobileSearchOpen(true)
        else inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // One search for all pages: on a list route it filters that list (?search=);
  // everywhere else (dashboard, details, profile) it opens the universal /search
  // page, which searches clients, bookings, invoices and receipts together.
  const onSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const q = (e.currentTarget.elements.namedItem('q') as HTMLInputElement | null)?.value.trim() ?? ''
    setMobileSearchOpen(false)
    const parts = pathname.split('/').filter(Boolean)
    const isListRoot = parts.length === 1 && ['clients', 'bookings', 'invoices', 'payments', 'reports'].includes(parts[0] ?? '')
    if (isListRoot) navigate(q ? `${pathname}?search=${encodeURIComponent(q)}` : pathname)
    else navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search')
  }

  const title = pageTitle(pathname)
  // Detail routes own their <h1> (entity name); the shell title is not a heading there.
  const isDetail = pathname.split('/').filter(Boolean).length > 1

  useEffect(() => {
    document.title = `${title} · Hoko Travel`
  }, [title])

  const segment = pathname.split('/').filter(Boolean)[0] ?? ''
  const createAction = ({
    dashboard: { label: 'New booking', to: '/bookings', event: 'hoko:new-booking' },
    clients: { label: 'New client', to: '/clients', event: 'hoko:new-client' },
    bookings: { label: 'New booking', to: '/bookings', event: 'hoko:new-booking' },
    invoices: { label: 'New invoice', to: '/invoices', event: 'hoko:new-invoice' },
    payments: { label: 'Record payment', to: '/payments', event: 'hoko:record-payment' },
    search: { label: 'New booking', to: '/bookings', event: 'hoko:new-booking' },
  } as const)[segment as 'dashboard' | 'clients' | 'bookings' | 'invoices' | 'payments' | 'search']

  const today = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date())

  return (
    <header className="no-print flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border bg-background/95 px-4 py-3 backdrop-blur-sm min-[821px]:px-6">
      <div className="min-w-0 flex-1">
        {isDetail ? (
          <>
            <Link
              to={`/${segment}`}
              aria-label={`Back to ${title}`}
              className="group inline-flex items-center gap-1.5 rounded-md font-display text-[22px] font-bold leading-tight tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring max-[640px]:text-[18px] lg:hidden"
            >
              <ArrowLeft aria-hidden="true" className="size-5 shrink-0 transition-transform motion-reduce:transition-none group-hover:-translate-x-0.5 motion-reduce:group-hover:translate-x-0" />
              {title}
            </Link>
            <p className="hidden font-display text-[22px] font-bold leading-tight tracking-tight lg:block">
              {title}
            </p>
          </>
        ) : (
          <h1 className="font-display text-[22px] font-bold leading-tight tracking-tight max-[640px]:text-[18px]">
            {title}
          </h1>
        )}
        <p className="mt-1 truncate text-xs text-muted-foreground max-[640px]:hidden">
          {today} · {activeBusiness?.name ?? ''}
        </p>
      </div>

      <form
          role="search"
          onSubmit={onSearch}
          className="hidden h-10 min-w-0 shrink items-center gap-2 rounded-xl border border-border bg-card px-3 text-muted-foreground min-[641px]:flex min-[641px]:w-72 min-[821px]:w-80 lg:w-96"
        >
          <Search aria-hidden="true" className="size-4 shrink-0" />
          <input
            ref={inputRef}
            name="q"
            type="search"
            aria-label="Search"
            placeholder="Search clients, invoices, bookings"
            className="min-w-0 flex-1 bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted-foreground"
          />
          <kbd className="hidden shrink-0 rounded-md border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:block">
            ⌘K
          </kbd>
        </form>

      <div className="flex flex-1 items-center justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Search"
          onClick={() => setMobileSearchOpen(true)}
          className="size-11 rounded-xl border border-border bg-card min-[641px]:hidden"
        >
          <Search className="size-[18px]" />
        </Button>
        {createAction && (
          <Button
            type="button"
            className="h-11 rounded-xl px-3 sm:px-4 max-[640px]:size-11 max-[640px]:px-0"
            onClick={() => {
              if (pathname === createAction.to || pathname.startsWith(`${createAction.to}/`)) {
                window.dispatchEvent(new CustomEvent(createAction.event))
                return
              }
              navigate(createAction.to, { state: { openNew: createAction.event } })
            }}
          >
            <Plus className="size-4" />
            <span className="max-[639px]:sr-only">{createAction.label}</span>
          </Button>
        )}
        <ThemeTools />
      </div>

      <Dialog open={mobileSearchOpen} onOpenChange={setMobileSearchOpen}>
        <DialogContent
          showCloseButton={false}
          aria-describedby={undefined}
          className="fixed inset-0 top-0 left-0 z-50 flex h-dvh max-h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none bg-background p-0 ring-0 min-[641px]:hidden"
        >
          <DialogTitle className="sr-only">Search</DialogTitle>
          <DialogDescription className="sr-only">Search clients, bookings, invoices and receipts.</DialogDescription>
          <form
            role="search"
            onSubmit={onSearch}
            className="flex items-center gap-2 border-b border-border px-3 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]"
          >
            <Search aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
            <input
              name="q"
              autoFocus
              type="search"
              aria-label="Search"
              placeholder="Search clients, invoices, bookings"
              className="min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
            />
            <Button type="button" variant="ghost" size="icon" className="size-11 rounded-xl" aria-label="Close search" onClick={() => setMobileSearchOpen(false)}>
              <X className="size-5" />
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </header>
  )
}
