import { apiClient } from './client'
import { authHeader } from './authHeader'
import type { ArchiveMonthOverview, DispensedStrip } from '../types/domain'

export const archiveApi = {
  drawer: (token: string, year?: number, month?: number) => {
    const params = new URLSearchParams()
    if (year) params.set('year', String(year))
    if (month) params.set('month', String(month))
    const qs = params.toString()
    return apiClient.get<ArchiveMonthOverview>(`/archive/drawer${qs ? `?${qs}` : ''}`, { headers: authHeader(token) })
  },

  stripDetails: (token: string, rollId: string) =>
    apiClient.get<DispensedStrip>(`/archive/strip/${rollId}`, { headers: authHeader(token) }),

  toggleZine: (token: string, rollId: string, isKeptForZine: boolean, note?: string) =>
    apiClient.post<void>(
      `/archive/strip/${rollId}/zine`,
      { is_kept_for_zine: isKeptForZine, note },
      { headers: authHeader(token) },
    ),
}
