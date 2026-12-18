import {
  BarChart3,
  CreditCard,
  Crown,
  FileText,
  LayoutDashboard,
  Plane,
  Settings,
  UserRound,
  Users,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  /** Phase 3: hidden for STAFF once the real session exists. */
  ownerOnly?: boolean
}

export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/clients', label: 'Clients', icon: Users },
  { to: '/bookings', label: 'Bookings', icon: Plane },
  { to: '/invoices', label: 'Invoices', icon: FileText },
  { to: '/payments', label: 'Payments & Receipts', icon: CreditCard },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/team', label: 'Team', icon: UsersRound, ownerOnly: true },
  { to: '/settings', label: 'Business Settings', icon: Settings, ownerOnly: true },
  { to: '/subscription', label: 'Subscription', icon: Crown, ownerOnly: true },
  { to: '/profile', label: 'Profile', icon: UserRound },
]

export const MOBILE_TABS = NAV_ITEMS.slice(0, 4)

/** Queue counts shown as nav badges (0 = hidden), from the dashboard summary. */
export interface NavBadges {
  bookings: number
  invoices: number
}

export function badgeFor(to: string, badges: NavBadges): number {
  if (to === '/bookings') return badges.bookings
  if (to === '/invoices') return badges.invoices
  return 0
}

export function badgeCls(to: string): string {
  return to === '/bookings' ? 'bg-amber-600' : 'bg-destructive'
}
