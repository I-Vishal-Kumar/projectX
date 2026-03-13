import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ClientUser } from '../types'

interface AuthState {
  user: ClientUser | null
  isAuthenticated: boolean
  isLoading: boolean
  sessionToken: string | null
  refreshToken: string | null
  setUser: (user: ClientUser | null) => void
  setTokens: (sessionToken: string, refreshToken: string) => void
  logout: () => void
  setLoading: (loading: boolean) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      sessionToken: null,
      refreshToken: null,
      
      setUser: (user) =>
        set({
          user,
          isAuthenticated: !!user,
        }),
      
      setTokens: (sessionToken, refreshToken) =>
        set({ sessionToken, refreshToken }),
      
      logout: () =>
        set({
          user: null,
          isAuthenticated: false,
          sessionToken: null,
          refreshToken: null,
        }),
      
      setLoading: (isLoading) => set({ isLoading }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ 
        user: state.user,
        sessionToken: state.sessionToken,
        refreshToken: state.refreshToken,
      }),
    }
  )
)

