import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ClientNotification, NotificationTypeType } from '../types'

interface NotificationState {
  notifications: ClientNotification[]
  unreadCount: number
  
  // Filters
  filter: NotificationTypeType | 'all'
  
  // Loading state
  isLoading: boolean

  // Actions
  setNotifications: (notifications: ClientNotification[]) => void
  addNotification: (notification: Omit<ClientNotification, 'id' | 'read' | 'createdAt' | 'updatedAt'>) => void
  markAsRead: (id: string) => void
  markAllAsRead: () => void
  removeNotification: (id: string) => void
  setFilter: (filter: NotificationTypeType | 'all') => void
  setLoading: (loading: boolean) => void
  clearAll: () => void
}

// Dummy notifications data
const dummyNotifications: ClientNotification[] = [
  {
    id: 'notif-1',
    userId: 'user-1',
    type: 'review',
    title: 'New Review Received',
    message: 'Jane Smith reviewed your submission "React Hook Optimization"',
    read: false,
    link: '/submissions/submission-1',
    createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'notif-2',
    userId: 'user-1',
    type: 'points',
    title: 'Points Earned',
    message: 'You earned 50 points for completing a review',
    read: false,
    link: '/points',
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'notif-3',
    userId: 'user-1',
    type: 'review',
    title: 'Review Accepted',
    message: 'Your review on "Node.js API Error Handling" was accepted',
    read: true,
    link: '/reviews/review-2',
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'notif-4',
    userId: 'user-1',
    type: 'leaderboard',
    title: 'Leaderboard Update',
    message: 'You moved up to rank #15 in Top Reviewers!',
    read: true,
    link: '/leaderboard',
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'notif-5',
    userId: 'user-1',
    type: 'submission',
    title: 'Submission Status Changed',
    message: 'Your submission "Python Data Processing" is now in review',
    read: false,
    link: '/submissions/submission-3',
    createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
  },
]

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set, get) => ({
      notifications: dummyNotifications,
      unreadCount: dummyNotifications.filter((n) => !n.read).length,
      filter: 'all',
      isLoading: false,

      setNotifications: (notifications) => {
        const unread = notifications.filter((n) => !n.read).length
        set({ notifications, unreadCount: unread })
      },

      addNotification: (notification) =>
        set((state) => {
          const newNotification: ClientNotification = {
            ...notification,
            id: `notif-${Date.now()}`,
            read: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }
          return {
            notifications: [newNotification, ...state.notifications],
            unreadCount: state.unreadCount + 1,
          }
        }),

      markAsRead: (id) =>
        set((state) => {
          const notification = state.notifications.find((n) => n.id === id)
          if (!notification || notification.read) {
            return state
          }
          return {
            notifications: state.notifications.map((n) =>
              n.id === id ? { ...n, read: true, updatedAt: new Date().toISOString() } : n
            ),
            unreadCount: Math.max(0, state.unreadCount - 1),
          }
        }),

      markAllAsRead: () =>
        set((state) => ({
          notifications: state.notifications.map((n) => ({
            ...n,
            read: true,
            updatedAt: new Date().toISOString(),
          })),
          unreadCount: 0,
        })),

      removeNotification: (id) =>
        set((state) => {
          const notification = state.notifications.find((n) => n.id === id)
          return {
            notifications: state.notifications.filter((n) => n.id !== id),
            unreadCount:
              notification && !notification.read
                ? Math.max(0, state.unreadCount - 1)
                : state.unreadCount,
          }
        }),

      setFilter: (filter) => set({ filter }),

      setLoading: (isLoading) => set({ isLoading }),

      clearAll: () => set({ notifications: [], unreadCount: 0 }),
    }),
    {
      name: 'notification-storage',
      partialize: (state) => ({
        notifications: state.notifications.slice(0, 100), // Cache recent notifications
      }),
    }
  )
)
