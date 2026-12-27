import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { LogOut, Plane } from 'lucide-react'
import { NAV_ITEMS, badgeCls, badgeFor, type NavBadges } from '@/lib/nav-items'
import { useSession } from '@/lib/session/session'
import { cn } from '@/lib/utils'

const ACTIVE = 'bg-white/12 text-white'
const IDLE = 'text-[var(--muted-dark)] hover:bg-white/10 hover:text-white'
const ROW =
  'relative flex h-12 w-full shrink-0 items-center rounded-xl transition-colors duration-200 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70'
const SLOT = 'relative flex w-[50px] shrink-0 justify-center'

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function Rail({ badges }: { badges: NavBadges }) {
  const { user, role, logout } = useSession()
  const [open, setOpen] = useState(false)
  const items = NAV_ITEMS.filter(
    (item) => item.to !== '/profile' && (!item.ownerOnly || role === 'OWNER'),
  )

  // Labels keep natural width in both states; the nav's overflow-hidden clips them
  // while collapsed, and they fade in (delayed) as the sidebar extends to the right.
  const labelCls = cn(
    'overflow-hidden whitespace-nowrap transition-opacity duration-200 motion-reduce:transition-none',
    open ? 'opacity-100 delay-75 motion-reduce:delay-0' : 'opacity-0 delay-0',
  )

  return (
    <>
      {/* Reserves the slim rail's space in the layout flow; the rail itself is fixed and extends over content when open. */}
      <div aria-hidden="true" className="hidden w-[74px] shrink-0 min-[821px]:block" />
      <nav
        aria-label="Main navigation"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}
        className={cn(
          'no-print fixed left-0 top-[14px] z-50 hidden h-[calc(100dvh-28px)] shrink-0 flex-col overflow-hidden rounded-[24px] border border-white/10 bg-[var(--surface-dark)] px-3 py-4 shadow-lg transition-[width] duration-200 ease-out motion-reduce:transition-none min-[821px]:flex',
          open ? 'w-64 shadow-2xl' : 'w-[74px]',
        )}
      >
        <NavLink
          to="/dashboard"
          aria-label="Hoko Travel home"
          title="Hoko Travel"
          className="flex h-12 shrink-0 items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <span className={SLOT}>
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Plane className="size-5" />
            </span>
          </span>
          <span className={cn(labelCls, 'font-display text-[19px] font-bold tracking-tight text-[var(--ice)]')}>
            Hoko Travel
          </span>
        </NavLink>

        <div className="mt-4 flex w-full flex-col gap-2.5">
          {items.map((item) => {
            const count = badgeFor(item.to, badges)
            return (
              <NavLink
                key={item.to}
                to={item.to}
                aria-label={count > 0 ? `${item.label} (${count})` : item.label}
                title={item.label}
                className={({ isActive }) => cn(ROW, isActive ? ACTIVE : IDLE)}
              >
                {({ isActive }) => (
                  <>
                    <span className={SLOT}>
                      <item.icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={isActive ? 2.4 : 1.8} />
                    </span>
                    <span className={labelCls}>{item.label}</span>
                    {count > 0 && (
                      <span
                        aria-hidden="true"
                        style={{ left: open ? 'calc(100% - 32px)' : '32px' }}
                        className={cn(
                          'absolute top-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-bold text-white transition-[left] duration-200 ease-out motion-reduce:transition-none',
                          badgeCls(item.to),
                        )}
                      >
                        {count}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            )
          })}
        </div>

        <div className="flex-1" />

        <NavLink
          to="/profile"
          aria-label="Profile"
          title={user ? `${user.name} (${role ?? ''})` : 'Profile'}
          className={({ isActive }) => cn(ROW, isActive ? ACTIVE : IDLE)}
        >
          <span className={SLOT}>
            <span
              aria-hidden="true"
              className="flex size-9 items-center justify-center rounded-full bg-primary font-display text-[13px] font-bold text-primary-foreground"
            >
              {user ? initials(user.name) : '…'}
            </span>
          </span>
          <span className={cn(labelCls, 'min-w-0 flex-1')}>
            <span className="block truncate text-sm font-semibold">{user?.name ?? 'Profile'}</span>
            <span className="block truncate text-xs font-normal opacity-70">{role ?? ''}</span>
          </span>
        </NavLink>

        <button
          type="button"
          aria-label="Log out"
          title="Log out"
          onClick={() => void logout()}
          className={cn(ROW, 'mt-2.5', 'text-red-300 hover:bg-red-500/10 hover:text-red-200')}
        >
          <span className={SLOT}>
            <LogOut aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.8} />
          </span>
          <span className={labelCls}>Log out</span>
        </button>
      </nav>
    </>
  )
}
