import { apiClient } from './client'
import { authHeader } from './authHeader'
import type { CoupleSummary, PartnerSummary } from '../types/domain'

export interface PairInvite {
  code: string
  expires_at: string
}

export interface PairStatus {
  is_paired: boolean
  couple: CoupleSummary | null
  partner: PartnerSummary | null
}

export const pairApi = {
  invite: (token: string) => apiClient.post<PairInvite>('/pair/invite', undefined, { headers: authHeader(token) }),

  join: (token: string, code: string) =>
    apiClient.post<{ couple_id: string }>('/pair/join', { code }, { headers: authHeader(token) }),

  status: (token: string) => apiClient.get<PairStatus>('/pair/status', { headers: authHeader(token) }),

  disconnect: (token: string) => apiClient.post<void>('/pair/disconnect', undefined, { headers: authHeader(token) }),
}
