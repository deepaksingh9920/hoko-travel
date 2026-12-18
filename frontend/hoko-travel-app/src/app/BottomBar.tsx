import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { NAV_ITEMS, badgeCls, badgeFor, type NavBadges } from '@/lib/nav-items'
import { MobileMoreSheet } from './MobileMoreSheet'
import { cn } from '@/lib/utils'

const TAB_TOS = ['/dashboard', '/clients', '/bookings', '/invoices'] as const

export function BottomBar({ badges }: { badges: NavBadges }) {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  const tabs = TAB_TOS.flatMap((to) => {
    const item = NAV_ITEMS.find((i) => i.to === to)
    return item ? [item] : []
  })
  const moreActive = NAV_ITEMS.filter((i) => !(TAB_TOS as readonly string[]).includes(i.to)).some(
    (i) => pathname === i.to || pathname.startsWith(`${i.to}/`),
  )

  const tabCls = (isActive: boolean) =>
    cn(
      'relative flex flex-1 flex-col items-center pb-1.5 pt-2.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
      isActive ? 'text-primary' : 'text-muted-foreground',
    )

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur-sm pb-[env(safe-area-inset-bottom)] min-[821px]:hidden"
      >
        <div className="flex">
          {tabs.map((item) => {
            const count = badgeFor(item.to, badges)
            return (
              <NavLink
                key={item.to}
                to={item.to}
                aria-label={count > 0 ? `${item.label} (${count})` : item.label}
                className={({ isActive }) => tabCls(isActive)}
              >
                {({ isActive }) => (
                  <>
                    {isActive && <span aria-hidden="true" className="absolute top-0 h-[2px] w-7 rounded-full bg-primary" />}
                    <span className="flex flex-col items-center gap-1 px-2 py-1">
                      <span className="relative block">
                        <item.icon className="size-5" strokeWidth={isActive ? 2.2 : 1.8} />
                        {count > 0 && (
                          <span aria-hidden="true" className={cn('absolute -right-3 -top-1.5 flex size-[18px] items-center justify-center rounded-full text-[10px] font-bold text-white', badgeCls(item.to))}>
                            {count}
                          </span>
                        )}
                      </span>
                      <span>{item.label}</span>
                    </span>
                  </>
                )}
              </NavLink>
            )
          })}

          <button type="button" aria-label="More" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)} className={tabCls(moreActive)}>
            {moreActive && <span aria-hidden="true" className="absolute top-0 h-[2px] w-7 rounded-full bg-primary" />}
            <span className="flex flex-col items-center gap-1 px-2 py-1">
              <Menu className="size-5" />
              <span>More</span>
            </span>
          </button>
        </div>
      </nav>

      <MobileMoreSheet open={open} onOpenChange={setOpen} badges={badges} tabTos={TAB_TOS} />
    </>
  )
}
