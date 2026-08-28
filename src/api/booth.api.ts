import { apiClient } from './client'
import { authHeader } from './authHeader'
import type { DispensedStrip, TodayRollState } from '../types/domain'

export interface UpdateThemeInput {
  look?: string
  paper?: string
  sticker_set?: string
}

export interface ShootResult {
  slot_index: number
  status: 'empty' | 'half' | 'completed' | 'missed'
  is_roll_dispensed: boolean
  my_photo_url: string
}

export interface TogetherInviteResult {
  id: string
  slot_index: number
  expires_at: string
}

export const boothApi = {
  today: (token: string) => apiClient.get<TodayRollState>('/booth/today', { headers: authHeader(token) }),

  updateTheme: (token: string, input: UpdateThemeInput) =>
    apiClient.post<TodayRollState>('/booth/theme', input, { headers: authHeader(token) }),

  shoot: (token: string, slotIndex: number, photo: Blob) => {
    const form = new FormData()
    form.append('photo', photo, 'exposure.jpg')
    return apiClient.post<ShootResult>(`/booth/exposure/${slotIndex}/shoot`, form, { headers: authHeader(token) })
  },

  shootTogether: (token: string, slotIndex: number, photo: Blob) => {
    const form = new FormData()
    form.append('photo', photo, 'exposure.jpg')
    return apiClient.post<ShootResult>(`/booth/exposure/${slotIndex}/shoot-together`, form, { headers: authHeader(token) })
  },

  sendTogetherInvite: (token: string, slotIndex: number) =>
    apiClient.post<TogetherInviteResult>('/booth/together/invite', { slot_index: slotIndex }, { headers: authHeader(token) }),

  respondTogetherInvite: (token: string, accept: boolean) =>
    apiClient.post<void>('/booth/together/respond', { accept }, { headers: authHeader(token) }),

  cancelTogetherInvite: (token: string) =>
    apiClient.post<void>('/booth/together/cancel', {}, { headers: authHeader(token) }),

  strip: (token: string, rollId?: string) =>
    apiClient.get<DispensedStrip>(`/booth/strip${rollId ? `?roll_id=${rollId}` : ''}`, { headers: authHeader(token) }),
}
