import type { MembershipItem, MembershipRole } from '@/lib/types'
import { request, type ApiCallOptions } from '@/lib/api/request'

export const teamApi = {
  listMembers: (options?: ApiCallOptions) => request<MembershipItem[]>('/memberships', { signal: options?.signal }),

  inviteMember: (body: {
    email: string;
    name?: string;
    phone?: string;
    role?: MembershipRole;
  }, options?: ApiCallOptions) =>
    request<MembershipItem>('/memberships/invite', { signal: options?.signal,
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateMemberRole: (membershipId: string, role: MembershipRole, options?: ApiCallOptions) =>
    request<MembershipItem>(`/memberships/${membershipId}/role`, { signal: options?.signal,
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  removeMember: (membershipId: string, options?: ApiCallOptions) =>
    request<{ removed: boolean; id: string }>(`/memberships/${membershipId}`, { signal: options?.signal,
      method: 'DELETE',
    }),
}
