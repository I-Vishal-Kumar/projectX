import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ClientPoints, ClientPointTransaction } from '../types'

interface PointsState {
  // Current user points
  points: ClientPoints | null
  
  // Points history
  transactions: ClientPointTransaction[]
  
  // Loading states
  isLoading: boolean
  isLoadingHistory: boolean
  
  // Pagination
  historyPage: number
  historyLimit: number
  historyTotal: number
  
  // Actions
  setPoints: (points: ClientPoints) => void
  addPoints: (amount: number) => void
  setTransactions: (transactions: ClientPointTransaction[], total?: number) => void
  addTransaction: (transaction: ClientPointTransaction) => void
  setHistoryPage: (page: number) => void
  setLoading: (loading: boolean) => void
  setLoadingHistory: (loading: boolean) => void
  clearPoints: () => void
}

export const usePointsStore = create<PointsState>()(
  persist(
    (set, get) => ({
      points: null,
      transactions: [],
      isLoading: false,
      isLoadingHistory: false,
      historyPage: 1,
      historyLimit: 20,
      historyTotal: 0,

      setPoints: (points) => set({ points }),

      addPoints: (amount) =>
        set((state) => {
          if (!state.points) return state
          return {
            points: {
              ...state.points,
              totalPoints: state.points.totalPoints + amount,
              weeklyPoints: state.points.weeklyPoints + amount,
              lastUpdated: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          }
        }),

      setTransactions: (transactions, total) =>
        set({
          transactions,
          historyTotal: total ?? transactions.length,
        }),

      addTransaction: (transaction) =>
        set((state) => ({
          transactions: [transaction, ...state.transactions],
          historyTotal: state.historyTotal + 1,
        })),

      setHistoryPage: (page) => set({ historyPage: page }),

      setLoading: (isLoading) => set({ isLoading }),

      setLoadingHistory: (isLoadingHistory) => set({ isLoadingHistory }),

      clearPoints: () =>
        set({
          points: null,
          transactions: [],
          historyPage: 1,
          historyTotal: 0,
        }),
    }),
    {
      name: 'points-storage',
      partialize: (state) => ({
        points: state.points,
        transactions: state.transactions.slice(0, 50), // Cache only recent transactions
        historyPage: state.historyPage,
      }),
    }
  )
)
