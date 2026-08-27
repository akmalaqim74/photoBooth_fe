import { apiClient } from './client'
import { authHeader } from './authHeader'
import type { UserProfileSummary } from '../types/domain'

export interface AuthResult {
  token: string
  user: UserProfileSummary
}

export interface RegisterInput {
  email: string
  password: string
  display_name: string
  timezone?: string
}

export interface LoginInput {
  email: string
  password: string
}

export const authApi = {
  register: (input: RegisterInput) => apiClient.post<AuthResult>('/auth/register', input),

  login: (input: LoginInput) => apiClient.post<AuthResult>('/auth/login', input),

  me: (token: string) => apiClient.get<UserProfileSummary>('/auth/me', { headers: authHeader(token) }),

  updateProfile: (token: string, input: Partial<Pick<UserProfileSummary, 'display_name' | 'avatar_url' | 'timezone'>>) =>
    apiClient.put<UserProfileSummary>('/auth/profile', input, { headers: authHeader(token) }),
}
