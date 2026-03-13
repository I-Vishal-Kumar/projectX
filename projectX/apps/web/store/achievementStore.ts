import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Achievement, UserAchievement } from '../types'

interface AchievementState {
  // All available achievements
  achievements: Achievement[]
  
  // User's unlocked achievements
  userAchievements: UserAchievement[]
  
  // Achievement progress (for locked achievements)
  progress: Record<string, number> // achievementId -> progress percentage
  
  // Loading states
  isLoading: boolean
  isLoadingUserAchievements: boolean
  
  // Actions
  setAchievements: (achievements: Achievement[]) => void
  setUserAchievements: (achievements: UserAchievement[]) => void
  unlockAchievement: (achievement: Achievement) => void
  updateProgress: (achievementId: string, progress: number) => void
  setLoading: (loading: boolean) => void
  setLoadingUserAchievements: (loading: boolean) => void
  clearAchievements: () => void
}

export const useAchievementStore = create<AchievementState>()(
  persist(
    (set, get) => ({
      achievements: [],
      userAchievements: [],
      progress: {},
      isLoading: false,
      isLoadingUserAchievements: false,

      setAchievements: (achievements) => set({ achievements }),

      setUserAchievements: (achievements) => set({ userAchievements: achievements }),

      unlockAchievement: (achievement) =>
        set((state) => {
          const userAchievement: UserAchievement = {
            id: `user-achievement-${Date.now()}`,
            userId: 'user-1', // This should come from auth store
            achievementId: achievement.id,
            achievement,
            unlockedAt: new Date().toISOString(),
          }
          
          return {
            userAchievements: [userAchievement, ...state.userAchievements],
            progress: Object.fromEntries(
              Object.entries(state.progress).filter(([id]) => id !== achievement.id)
            ),
          }
        }),

      updateProgress: (achievementId, progress) =>
        set((state) => ({
          progress: {
            ...state.progress,
            [achievementId]: progress,
          },
        })),

      setLoading: (isLoading) => set({ isLoading }),

      setLoadingUserAchievements: (isLoadingUserAchievements) =>
        set({ isLoadingUserAchievements }),

      clearAchievements: () =>
        set({
          achievements: [],
          userAchievements: [],
          progress: {},
        }),
    }),
    {
      name: 'achievement-storage',
      partialize: (state) => ({
        userAchievements: state.userAchievements,
        progress: state.progress,
      }),
    }
  )
)
