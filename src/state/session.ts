import { create } from 'zustand'
import { authApi, type LoginInput, type RegisterInput } from '../api/auth.api'
import { ApiError } from '../api/client'
import type { UserProfileSummary } from '../types/domain'

const TOKEN_KEY = 'halfsies.token'

type Status = 'idle' | 'loading' | 'ready' | 'error'

interface SessionState {
  status: Status
  token: string | null
  user: UserProfileSummary | null
  error: string | null
  hydrate: () => Promise<void>
  login: (input: LoginInput) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: () => void
  refreshUser: () => Promise<void>
  setUser: (user: UserProfileSummary) => void
}

const friendlyError = (err: unknown, fallback: string): string => (err instanceof ApiError ? err.message : fallback)

// A stored token means there's a session to validate -- start at 'loading',
// not 'idle', so route guards don't redirect to /auth before hydrate() (only
// called from an effect, which runs after the first render) gets a chance to
// run. Computed once at module load, synchronously, from localStorage.
const initialToken = (() => {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
})()

let hydrationStarted = false

export const useSessionStore = create<SessionState>((set, get) => ({
  status: initialToken ? 'loading' : 'idle',
  token: null,
  user: null,
  error: null,

  hydrate: async () => {
    if (hydrationStarted) return
    hydrationStarted = true

    const token = localStorage.getItem(TOKEN_KEY)
    if (!token) {
      set({ status: 'idle' })
      return
    }

    try {
      const user = await authApi.me(token)
      set({ status: 'ready', token, user, error: null })
    } catch {
      localStorage.removeItem(TOKEN_KEY)
      set({ status: 'idle', token: null, user: null })
    }
  },

  login: async (input) => {
    set({ status: 'loading', error: null })
    try {
      const { token, user } = await authApi.login(input)
      localStorage.setItem(TOKEN_KEY, token)
      set({ status: 'ready', token, user })
    } catch (err) {
      set({ status: 'error', error: friendlyError(err, 'Could not log in. Try again.') })
      throw err
    }
  },

  register: async (input) => {
    set({ status: 'loading', error: null })
    try {
      const { token, user } = await authApi.register(input)
      localStorage.setItem(TOKEN_KEY, token)
      set({ status: 'ready', token, user })
    } catch (err) {
      set({ status: 'error', error: friendlyError(err, 'Could not create your account. Try again.') })
      throw err
    }
  },

  logout: () => {
    localStorage.removeItem(TOKEN_KEY)
    set({ status: 'idle', token: null, user: null, error: null })
  },

  refreshUser: async () => {
    const { token } = get()
    if (!token) return
    const user = await authApi.me(token)
    set({ user })
  },

  setUser: (user) => set({ user }),
}))
