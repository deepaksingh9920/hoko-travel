export type NavSection =
  | 'dashboard'
  | 'clients'
  | 'bookings'
  | 'invoices'
  | 'payments'
  | 'reports'
  | 'team'
  | 'settings'
  | 'subscription'
  | 'profile';

export interface AppRoute {
  section: NavSection;
  entityId?: string;
}

const VALID_SECTIONS: ReadonlySet<string> = new Set<NavSection>([
  'dashboard',
  'clients',
  'bookings',
  'invoices',
  'payments',
  'reports',
  'team',
  'settings',
  'subscription',
  'profile',
]);

export function parseHashRoute(hash: string): AppRoute {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned) {
    return { section: 'dashboard' };
  }

  const [rawSection, rawId] = cleaned.split('/');
  const section = VALID_SECTIONS.has(rawSection)
    ? (rawSection as NavSection)
    : 'dashboard';

  return {
    section,
    entityId: rawId && rawId.trim() ? rawId.trim() : undefined,
  };
}

export function navigateTo(section: NavSection, entityId?: string): void {
  const nextHash = entityId ? `#/${section}/${entityId}` : `#/${section}`;
  if (window.location.hash !== nextHash) {
    window.location.hash = nextHash;
  }
}
