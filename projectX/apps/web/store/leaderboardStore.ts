import { create } from 'zustand'
import type { WeeklyLeaderboard, ClientUser } from '../types'

type LeaderboardCategory = 'top_reviewers' | 'most_improved' | 'most_active' | 'highest_rated'

interface LeaderboardState {
  // Current week leaderboards
  leaderboards: Record<LeaderboardCategory, WeeklyLeaderboard | null>
  
  // All-time leaderboards
  allTimeLeaderboards: Record<LeaderboardCategory, WeeklyLeaderboard | null>
  
  // User's position in each category
  userPositions: Record<LeaderboardCategory, number | null>
  
  // Loading states
  isLoading: boolean
  isLoadingAllTime: boolean
  
  // Current category filter
  currentCategory: LeaderboardCategory
  
  // Time period
  timePeriod: 'weekly' | 'all_time'
  
  // Actions
  setLeaderboard: (category: LeaderboardCategory, leaderboard: WeeklyLeaderboard) => void
  setAllTimeLeaderboard: (category: LeaderboardCategory, leaderboard: WeeklyLeaderboard) => void
  setUserPosition: (category: LeaderboardCategory, position: number | null) => void
  setCurrentCategory: (category: LeaderboardCategory) => void
  setTimePeriod: (period: 'weekly' | 'all_time') => void
  setLoading: (loading: boolean) => void
  setLoadingAllTime: (loading: boolean) => void
  clearLeaderboards: () => void
}

// Dummy data generator
const generateDummyRankings = (count: number, startRank: number = 1): WeeklyLeaderboard['rankings'] => {
  return Array.from({ length: count }, (_, i) => {
    const rank = startRank + i
    const userId = `user-${rank}`
    return {
      userId,
      user: {
        id: userId,
        email: `user${rank}@example.com`,
        name: `User ${rank}`,
        githubUsername: `user${rank}`,
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=User${rank}`,
        role: 'developer' as const,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      rank,
      score: 10000 - rank * 100 + Math.floor(Math.random() * 50),
      change: Math.floor(Math.random() * 5) - 2, // -2 to +2
      metadata: {},
    }
  })
}

const currentWeek = Math.ceil((Date.now() - new Date(new Date().getFullYear(), 0, 1).getTime()) / (7 * 24 * 60 * 60 * 1000))
const currentYear = new Date().getFullYear()

const dummyTopReviewers: WeeklyLeaderboard = {
  id: 'lb-top-reviewers',
  week: currentWeek,
  year: currentYear,
  category: 'top_reviewers',
  rankings: generateDummyRankings(100),
  computedAt: new Date().toISOString(),
  periodStart: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
  periodEnd: new Date().toISOString(),
}

const dummyMostImproved: WeeklyLeaderboard = {
  id: 'lb-most-improved',
  week: currentWeek,
  year: currentYear,
  category: 'most_improved',
  rankings: generateDummyRankings(100),
  computedAt: new Date().toISOString(),
  periodStart: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
  periodEnd: new Date().toISOString(),
}

const dummyMostActive: WeeklyLeaderboard = {
  id: 'lb-most-active',
  week: currentWeek,
  year: currentYear,
  category: 'most_active',
  rankings: generateDummyRankings(100),
  computedAt: new Date().toISOString(),
  periodStart: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
  periodEnd: new Date().toISOString(),
}

const dummyHighestRated: WeeklyLeaderboard = {
  id: 'lb-highest-rated',
  week: currentWeek,
  year: currentYear,
  category: 'highest_rated',
  rankings: generateDummyRankings(100),
  computedAt: new Date().toISOString(),
  periodStart: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
  periodEnd: new Date().toISOString(),
}

export const useLeaderboardStore = create<LeaderboardState>((set) => ({
  leaderboards: {
    top_reviewers: dummyTopReviewers,
    most_improved: dummyMostImproved,
    most_active: dummyMostActive,
    highest_rated: dummyHighestRated,
  },
  allTimeLeaderboards: {
    top_reviewers: null,
    most_improved: null,
    most_active: null,
    highest_rated: null,
  },
  userPositions: {
    top_reviewers: 15,
    most_improved: 8,
    most_active: 23,
    highest_rated: 12,
  },
  isLoading: false,
  isLoadingAllTime: false,
  currentCategory: 'top_reviewers',
  timePeriod: 'weekly',

  setLeaderboard: (category, leaderboard) =>
    set((state) => ({
      leaderboards: {
        ...state.leaderboards,
        [category]: leaderboard,
      },
    })),

  setAllTimeLeaderboard: (category, leaderboard) =>
    set((state) => ({
      allTimeLeaderboards: {
        ...state.allTimeLeaderboards,
        [category]: leaderboard,
      },
    })),

  setUserPosition: (category, position) =>
    set((state) => ({
      userPositions: {
        ...state.userPositions,
        [category]: position,
      },
    })),

  setCurrentCategory: (category) => set({ currentCategory: category }),

  setTimePeriod: (timePeriod) => set({ timePeriod }),

  setLoading: (isLoading) => set({ isLoading }),

  setLoadingAllTime: (isLoadingAllTime) => set({ isLoadingAllTime }),

  clearLeaderboards: () =>
    set({
      leaderboards: {
        top_reviewers: null,
        most_improved: null,
        most_active: null,
        highest_rated: null,
      },
      allTimeLeaderboards: {
        top_reviewers: null,
        most_improved: null,
        most_active: null,
        highest_rated: null,
      },
      userPositions: {
        top_reviewers: null,
        most_improved: null,
        most_active: null,
        highest_rated: null,
      },
    }),
}))
