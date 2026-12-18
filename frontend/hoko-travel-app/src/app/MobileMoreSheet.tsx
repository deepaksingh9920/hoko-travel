import { NavLink, useLocation } from 'react-router-dom'
import { Check, LogOut } from 'lucide-react'
import { toast } from 'sonner'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { ApiError } from '@/lib/api'
import { NAV_ITEMS, badgeCls, badgeFor, type NavBadges } from '@/lib/nav-items'
import { useSession } from '@/lib/session/session'
import { ThemeTools } from './ThemeTools'
import { cn } from '@/lib/utils'

function initials(name: string): string {
  return name.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('')
}

interface MobileMoreSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  badges: NavBadges
  tabTos: readonly string[]
}

export function MobileMoreSheet({ open, onOpenChange, badges, tabTos }: MobileMoreSheetProps) {
  const { pathname } = useLocation()
  const { user, role, businesses, activeBusiness, switchBusiness, logout } = useSession()

  const moreItems = NAV_ITEMS.filter(
    (item) => !tabTos.includes(item.to) && (!item.ownerOnly || role === 'OWNER'),
  )

  const switchTo = async (businessId: string) => {
    if (businessId === activeBusiness?.id) {
      onOpenChange(false)
      return
    }
    try {
      await switchBusiness(businessId)
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not switch workspace.')
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto rounded-t-[24px] px-3 pb-4 pt-2">
        <SheetHeader className="px-2 text-left">
          <SheetTitle>Menu</SheetTitle>
          <SheetDescription className="sr-only">All sections, appearance, workspace and account</SheetDescription>
        </SheetHeader>

        {user && (
          <div className="flex items-center gap-3 px-3 py-1">
            <span
              aria-hidden="true"
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary font-display text-sm font-bold text-primary-foreground"
            >
              {initials(user.name)}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-semibold">{user.name}</span>
              <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
            </span>
          </div>
        )}

        <div className="px-3 pt-2">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">Appearance</span>
          <ThemeTools forceSwatches />
        </div>

        <nav aria-label="All sections" className="flex flex-col gap-1">
          {moreItems.map((item) => {
            const count = badgeFor(item.to, badges)
            const isActive = pathname === item.to || pathname.startsWith(`${item.to}/`)
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => onOpenChange(false)}
                aria-label={count > 0 ? `${item.label} (${count})` : item.label}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex h-12 items-center gap-3.5 rounded-xl px-3 text-[15px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isActive ? 'bg-muted font-bold text-foreground' : 'font-medium text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                )}
              >
                <item.icon aria-hidden="true" className="size-6 shrink-0" strokeWidth={isActive ? 2.4 : 1.8} />
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {count > 0 && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-bold text-white',
                      badgeCls(item.to),
                    )}
                  >
                    {count}
                  </span>
                )}
              </NavLink>
            )
          })}
        </nav>

        {businesses.length > 1 && (
          <div className="mt-3 border-t border-border px-0 pt-3">
            <p className="px-3 pb-1 text-xs font-medium text-muted-foreground">Workspace</p>
            <div className="flex flex-col gap-1">
              {businesses.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => void switchTo(b.id)}
                  className="flex h-12 items-center gap-3 rounded-xl px-3 text-left text-[15px] font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="min-w-0 flex-1 truncate">{b.name}</span>
                  {b.id === activeBusiness?.id && <Check aria-hidden="true" className="size-5 shrink-0 text-primary" />}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-3 border-t border-border pt-3">
          <button
            type="button"
            onClick={() => { onOpenChange(false); void logout() }}
            className="flex h-12 w-full items-center gap-3.5 rounded-xl px-3 text-[15px] font-medium text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <LogOut aria-hidden="true" className="size-6 shrink-0" strokeWidth={1.8} />
            <span>Log out</span>
          </button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
