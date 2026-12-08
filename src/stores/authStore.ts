import { create } from 'zustand'
import { UserSummary, LoginRequest } from '@/types/auth'
import { STORAGE_KEYS } from '@/constants/auth'
import { authService } from '@/services/auth/authService'
import { forceLogoutAndRedirect } from '@/services/api/axiosClient'
import { clearActivityCache } from '@/services/activityHistory/activityCache'

interface AuthState {
  user: UserSummary | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  isLoading: boolean
  isInitialized: boolean
  login: (payload: LoginRequest) => Promise<void>
  logout: () => Promise<void>
  fetchCurrentUser: () => Promise<void>
  updateUserSummary: (data: Partial<UserSummary>) => void
  initAuth: () => Promise<void>
}

const getStoredUser = (): UserSummary | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export const useAuthStore = create<AuthState>((set, get) => {
  // Listen to forced logout events from axios interceptor
  if (typeof window !== 'undefined') {
    window.addEventListener('auth:logout', () => {
      clearActivityCache()
      set({
        user: null,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
        isLoading: false,
      })
    })
  }

  return {
    user: getStoredUser(),
    accessToken: localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN),
    refreshToken: localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN),
    isAuthenticated: !!localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN),
    isLoading: false,
    isInitialized: false,

    login: async (payload: LoginRequest) => {
      clearActivityCache()
      set({ isLoading: true })
      try {
        const response = await authService.login(payload)
        const { accessToken, refreshToken, user } = response

        localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, accessToken)
        localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken)
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user))

        set({
          user,
          accessToken,
          refreshToken,
          isAuthenticated: true,
          isLoading: false,
        })
      } catch (error) {
        set({ isLoading: false })
        throw error
      }
    },

    logout: async () => {
      const refreshToken = get().refreshToken || localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN)
      const accessToken = get().accessToken || localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)
      try {
        if (refreshToken || accessToken) {
          await Promise.race([
            authService.logout(refreshToken),
            new Promise<void>(resolve => window.setTimeout(resolve, 1500)),
          ])
        }
      } catch {
        // Ignore remote logout errors so local session cleanup always succeeds
      } finally {
        clearActivityCache()
        forceLogoutAndRedirect()
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          isLoading: false,
        })
      }
    },

    fetchCurrentUser: async () => {
      try {
        const prevUser = get().user
        const currentUser = await authService.getCurrentUser()
        const userSummary: UserSummary = {
          id: currentUser.id,
          username: currentUser.username,
          email: currentUser.email,
          fullName: currentUser.fullName,
          avatar: currentUser.avatar,
          role: currentUser.role,
          dealerId: currentUser.dealerId,
          dealerName: currentUser.dealerName,
          dealerCode: currentUser.dealerCode,
        }
        if (
          prevUser &&
          (prevUser.id !== userSummary.id ||
            prevUser.role !== userSummary.role ||
            prevUser.dealerId !== userSummary.dealerId)
        ) {
          clearActivityCache()
        }
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userSummary))
        set({ user: userSummary, isAuthenticated: true })
      } catch {
        get().logout()
      }
    },

    updateUserSummary: (data: Partial<UserSummary>) => {
      const current = get().user
      if (current) {
        const updated = { ...current, ...data }
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updated))
        set({ user: updated })
      }
    },

    initAuth: async () => {
      const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)
      if (token) {
        try {
          await get().fetchCurrentUser()
        } catch {
          get().logout()
        }
      }
      set({ isInitialized: true })
    },
  }
})
