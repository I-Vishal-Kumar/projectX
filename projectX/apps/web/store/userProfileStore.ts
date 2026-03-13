import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { UserProfile, ClientUser } from '../types'

interface UserProfileState {
  // Current user profile
  profile: UserProfile | null
  user: ClientUser | null
  
  // Other user profiles (cached)
  profiles: Record<string, UserProfile>
  
  // Loading states
  isLoading: boolean
  isUpdating: boolean
  
  // Actions
  setProfile: (profile: UserProfile, user?: ClientUser) => void
  setUser: (user: ClientUser) => void
  updateProfile: (updates: Partial<UserProfile>) => void
  clearProfile: () => void
  setLoading: (loading: boolean) => void
  setUpdating: (updating: boolean) => void
  
  // Cache management
  cacheProfile: (userId: string, profile: UserProfile) => void
  getCachedProfile: (userId: string) => UserProfile | null
  clearCache: () => void
}

export const useUserProfileStore = create<UserProfileState>()(
  persist(
    (set, get) => ({
      profile: null,
      user: null,
      profiles: {},
      isLoading: false,
      isUpdating: false,

      setProfile: (profile, user) =>
        set({
          profile,
          user: user || get().user,
          profiles: {
            ...get().profiles,
            [profile.userId]: profile,
          },
        }),

      setUser: (user) => set({ user }),

      updateProfile: (updates) =>
        set((state) => {
          if (!state.profile) return state
          const updated = { ...state.profile, ...updates, updatedAt: new Date().toISOString() }
          return {
            profile: updated,
            profiles: {
              ...state.profiles,
              [updated.userId]: updated,
            },
          }
        }),

      clearProfile: () => set({ profile: null, user: null }),

      setLoading: (isLoading) => set({ isLoading }),

      setUpdating: (isUpdating) => set({ isUpdating }),

      cacheProfile: (userId, profile) =>
        set((state) => ({
          profiles: {
            ...state.profiles,
            [userId]: profile,
          },
        })),

      getCachedProfile: (userId) => {
        return get().profiles[userId] || null
      },

      clearCache: () => set({ profiles: {} }),
    }),
    {
      name: 'user-profile-storage',
      partialize: (state) => ({
        profile: state.profile,
        user: state.user,
        profiles: state.profiles,
      }),
    }
  )
)
