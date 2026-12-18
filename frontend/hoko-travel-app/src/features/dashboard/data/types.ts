export type MoneyStatus = 'due' | 'overdue' | 'settled' | 'visa'

export interface DashboardKpis {
  departuresTodayCount: number
  nextDepartureLabel: string | null
  outstandingPaise: number
  openInvoices: number
  overduePaise: number
  overdueCount: number
  oldestOverdueDays: number | null
  proformaOverduePaise: number
  receivedTodayPaise: number
  receiptsToday: number
  bookingsThisWeek: number
  departingThisWeek: number
  futureThisWeek: number
}

export interface DepartureRow {
  id: string
  bookingId: string
  dayLabel: string
  subLabel: string
  routeLabel: string
  title: string
  clientName: string
  clientPhone: string | null
  travellers: number | null
  status: MoneyStatus
  statusAmountPaise: number | null
}

export interface CollectRow {
  id: string
  clientName: string
  docLabel: string
  detailLabel: string
  amountPaise: number
  invoiceId: string
  bookingId: string
  status: MoneyStatus
}

export interface ActivityItem {
  id: string
  timeLabel: string
  title: string
  detail: string
  amountLabel: string
  tone: 'success' | 'neutral'
}

export interface AgingBucket {
  id: string
  label: string
  amountPaise: number
  note: string
  tone: 'current' | 'warning' | 'orange' | 'danger'
}

export interface ReceivedDay {
  label: string
  amountPaise: number
  isToday?: boolean
}

export interface RadarItem {
  id: string
  tone: 'danger' | 'warning' | 'primary'
  title: string
  detail: string
  bookingId?: string
}

export interface DashboardView {
  currency: string
  monthLabel: string
  kpis: DashboardKpis
  departures: DepartureRow[]
  collect: CollectRow[]
  activity: ActivityItem[]
  aging: AgingBucket[]
  receivedMonthPaise: number
  receivedCount: number
  receivedRangeLabel: string
  series: ReceivedDay[]
  todayReceivedLabel: string
  yesterdayReceivedLabel: string
  radar: RadarItem[]
}
