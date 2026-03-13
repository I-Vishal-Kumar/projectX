import { create } from 'zustand'
import type { ReviewQueueItem } from '../types'

interface ReviewQueueState {
  // Available reviews in queue
  availableReviews: ReviewQueueItem[]
  
  // User's claimed reviews
  claimedReviews: ReviewQueueItem[]
  
  // User's submissions in queue
  mySubmissionsInQueue: ReviewQueueItem[]
  
  // Filters
  filters: {
    language?: string
    difficulty?: 'beginner' | 'intermediate' | 'advanced'
    minPoints?: number
    maxTime?: number
    skills?: string[]
  }
  
  // Sorting
  sortBy: 'newest' | 'oldest' | 'points' | 'priority'
  
  // Loading states
  isLoading: boolean
  isLoadingClaimed: boolean
  
  // Pagination
  page: number
  limit: number
  total: number
  
  // Actions
  setAvailableReviews: (reviews: ReviewQueueItem[], total?: number) => void
  addToQueue: (item: ReviewQueueItem) => void
  removeFromQueue: (itemId: string) => void
  claimReview: (itemId: string) => void
  releaseReview: (itemId: string) => void
  setClaimedReviews: (reviews: ReviewQueueItem[]) => void
  setMySubmissionsInQueue: (reviews: ReviewQueueItem[]) => void
  setFilters: (filters: Partial<ReviewQueueState['filters']>) => void
  clearFilters: () => void
  setSortBy: (sortBy: ReviewQueueState['sortBy']) => void
  setPage: (page: number) => void
  setLoading: (loading: boolean) => void
  setLoadingClaimed: (loading: boolean) => void
  clearQueue: () => void
}

export const useReviewQueueStore = create<ReviewQueueState>((set, get) => ({
  availableReviews: [],
  claimedReviews: [],
  mySubmissionsInQueue: [],
  filters: {},
  sortBy: 'newest',
  isLoading: false,
  isLoadingClaimed: false,
  page: 1,
  limit: 20,
  total: 0,

  setAvailableReviews: (reviews, total) =>
    set({
      availableReviews: reviews,
      total: total ?? reviews.length,
    }),

  addToQueue: (item) =>
    set((state) => ({
      availableReviews: [item, ...state.availableReviews],
      total: state.total + 1,
    })),

  removeFromQueue: (itemId) =>
    set((state) => ({
      availableReviews: state.availableReviews.filter((r) => r.id !== itemId),
      total: Math.max(0, state.total - 1),
    })),

  claimReview: (itemId) =>
    set((state) => {
      const item = state.availableReviews.find((r) => r.id === itemId)
      if (!item) return state
      
      const claimed = {
        ...item,
        status: 'claimed' as const,
        claimedBy: 'user-1',
        claimedAt: new Date().toISOString(),
      }
      
      return {
        availableReviews: state.availableReviews.filter((r) => r.id !== itemId),
        claimedReviews: [claimed, ...state.claimedReviews],
        total: Math.max(0, state.total - 1),
      }
    }),

  releaseReview: (itemId) =>
    set((state) => {
      const item = state.claimedReviews.find((r) => r.id === itemId)
      if (!item) return state
      
      const released = {
        ...item,
        status: 'open' as const,
        claimedBy: undefined,
        claimedAt: undefined,
      }
      
      return {
        availableReviews: [released, ...state.availableReviews],
        claimedReviews: state.claimedReviews.filter((r) => r.id !== itemId),
        total: state.total + 1,
      }
    }),

  setClaimedReviews: (reviews) => set({ claimedReviews: reviews }),

  setMySubmissionsInQueue: (reviews) => set({ mySubmissionsInQueue: reviews }),

  setFilters: (filters) =>
    set((state) => ({
      filters: { ...state.filters, ...filters },
      page: 1, // Reset to first page when filters change
    })),

  clearFilters: () => set({ filters: {}, page: 1 }),

  setSortBy: (sortBy) => set({ sortBy, page: 1 }),

  setPage: (page) => set({ page }),

  setLoading: (isLoading) => set({ isLoading }),

  setLoadingClaimed: (isLoadingClaimed) => set({ isLoadingClaimed }),

  clearQueue: () =>
    set({
      availableReviews: [],
      claimedReviews: [],
      mySubmissionsInQueue: [],
      page: 1,
      total: 0,
    }),
}))
