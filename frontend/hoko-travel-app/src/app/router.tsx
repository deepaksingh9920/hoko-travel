import { Navigate, createBrowserRouter, useLocation } from 'react-router-dom'
import { AuthPage } from '@/features/auth/pages/AuthPage'
import { LegalPage } from '@/features/auth/pages/LegalPage'
import { BookingDetailPage } from '@/features/bookings/pages/BookingDetailPage'
import { BookingsPage } from '@/features/bookings/pages/BookingsPage'
import { ClientDetailPage } from '@/features/clients/pages/ClientDetailPage'
import { ClientsPage } from '@/features/clients/pages/ClientsPage'
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage'
import { InvoiceDetailPage } from '@/features/billing/pages/InvoiceDetailPage'
import { InvoicesPage } from '@/features/billing/pages/InvoicesPage'
import { BusinessSettingsPage } from '@/features/settings/pages/BusinessSettingsPage'
import { PaymentsPage } from '@/features/billing/pages/PaymentsPage'
import { ProfilePage } from '@/features/profile/pages/ProfilePage'
import { SearchResultsPage } from './SearchResultsPage'
import { ReportsPage } from '@/features/reports/pages/ReportsPage'
import { SubscriptionPage } from '@/features/subscription/pages/SubscriptionPage'
import { TeamPage } from '@/features/team/pages/TeamPage'
import { AppShell } from './AppShell'
import { SplitLayout } from './SplitLayout'
import { RequireAuth, RequireBusiness, RequireOwner } from './guards'

function PlaceholderPage({ title, message }: { title: string; message: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border p-8">
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{message}</p>
    </div>
  )
}

function IndexRedirect() {
  const { search } = useLocation()
  const verifyToken = new URLSearchParams(search).get('verifyToken')
  const target = verifyToken
    ? `/dashboard?verifyToken=${encodeURIComponent(verifyToken)}`
    : '/dashboard'
  return <Navigate to={target} replace />
}

export const router = createBrowserRouter([
  { path: '/login', element: <AuthPage /> },
  { path: '/privacy', element: <LegalPage kind="privacy" /> },
  { path: '/terms', element: <LegalPage kind="terms" /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <IndexRedirect /> },
          { path: 'dashboard', element: <DashboardPage /> },
          {
            element: <RequireBusiness />,
            children: [
              { path: 'clients', element: <SplitLayout param="clientId" list={<ClientsPage />} detail={<ClientDetailPage />} /> },
              { path: 'clients/:clientId', element: <SplitLayout param="clientId" list={<ClientsPage />} detail={<ClientDetailPage />} /> },
              { path: 'bookings', element: <SplitLayout param="bookingId" list={<BookingsPage />} detail={<BookingDetailPage />} /> },
              { path: 'bookings/:bookingId', element: <SplitLayout param="bookingId" list={<BookingsPage />} detail={<BookingDetailPage />} /> },
              { path: 'invoices', element: <SplitLayout param="invoiceId" list={<InvoicesPage />} detail={<InvoiceDetailPage />} /> },
              { path: 'invoices/:invoiceId', element: <SplitLayout param="invoiceId" list={<InvoicesPage />} detail={<InvoiceDetailPage />} /> },
              { path: 'payments', element: <PaymentsPage /> },
              { path: 'search', element: <SearchResultsPage /> },
              { path: 'reports', element: <ReportsPage /> },
              { path: 'profile', element: <ProfilePage /> },
              {
                element: <RequireOwner />,
                children: [
                  { path: 'team', element: <TeamPage /> },
                  { path: 'settings', element: <BusinessSettingsPage /> },
                  { path: 'subscription', element: <SubscriptionPage /> },
                ],
              },
            ],
          },
          { path: '*', element: <PlaceholderPage title="Page not found" message="This page doesn’t exist." /> },
        ],
      },
    ],
  },
])
