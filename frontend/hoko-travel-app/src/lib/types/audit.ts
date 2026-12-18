export interface AuditLogItem {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  at: string;
  details: Record<string, unknown>;
  user: { id: string; name: string; email: string } | null;
}
