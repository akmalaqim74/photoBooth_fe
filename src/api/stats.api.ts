import { apiClient } from './client'
import { authHeader } from './authHeader'
import type { RelationshipStats } from '../types/domain'

export const statsApi = {
  us: (token: string) => apiClient.get<RelationshipStats>('/stats/us', { headers: authHeader(token) }),
}
