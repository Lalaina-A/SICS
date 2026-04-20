import { create } from 'zustand'
import api from '../api/client'

export interface AuthUser {
  id: number
  email: string
  username: string
  role: 'USER' | 'MANAGER' | 'ADMIN'
  clearance_level: 1 | 2 | 3 | 4
  totp_enabled: boolean
}

interface AuthState {
  user: AuthUser | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean

  login: (email: string, password: string) => Promise<void>
  signup: (email: string, username: string, password: string) => Promise<void>
  logout: () => void
  verifyTOTP: (code: string) => Promise<void>
  setupTOTP: () => Promise<{ qr_code: string; secret: string }>
  loadAuthFromStorage: () => void
  setAuthTokens: (accessToken: string, refreshToken: string, user: AuthUser) => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,

  login: async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password })
    const { access_token, refresh_token, user } = response.data
    set({
      accessToken: access_token,
      refreshToken: refresh_token,
      user,
      isAuthenticated: true,
    })
    localStorage.setItem('access_token', access_token)
    localStorage.setItem('refresh_token', refresh_token)
    localStorage.setItem('user', JSON.stringify(user))
  },

  signup: async (email: string, username: string, password: string) => {
    const response = await api.post('/auth/signup', { email, username, password })
    const { access_token, refresh_token, user } = response.data
    set({
      accessToken: access_token,
      refreshToken: refresh_token,
      user,
      isAuthenticated: true,
    })
    localStorage.setItem('access_token', access_token)
    localStorage.setItem('refresh_token', refresh_token)
    localStorage.setItem('user', JSON.stringify(user))
  },

  logout: () => {
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
    })
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('user')
    api.defaults.headers.common['Authorization'] = ''
  },

  verifyTOTP: async (code: string) => {
    const response = await api.post('/auth/totp/verify', { code })
    const { access_token, refresh_token, user } = response.data
    set({
      accessToken: access_token,
      refreshToken: refresh_token,
      user,
      isAuthenticated: true,
    })
    localStorage.setItem('access_token', access_token)
    localStorage.setItem('refresh_token', refresh_token)
  },

  setupTOTP: async () => {
    const response = await api.post('/auth/totp/setup')
    return response.data
  },

  loadAuthFromStorage: () => {
    const accessToken = localStorage.getItem('access_token')
    const refreshToken = localStorage.getItem('refresh_token')
    const user = localStorage.getItem('user')

    if (accessToken && refreshToken && user) {
      set({
        accessToken,
        refreshToken,
        user: JSON.parse(user),
        isAuthenticated: true,
      })
      api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`
    }
  },

  setAuthTokens: (accessToken: string, refreshToken: string, user: AuthUser) => {
    set({
      accessToken,
      refreshToken,
      user,
      isAuthenticated: true,
    })
    localStorage.setItem('access_token', accessToken)
    localStorage.setItem('refresh_token', refreshToken)
    localStorage.setItem('user', JSON.stringify(user))
    api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`
  },
}))
