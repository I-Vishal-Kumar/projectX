import { z } from 'zod'
import { protectedProcedure, router } from '../trpc/procedures.js'
import { Notification } from '../db/models/index.js'
import { userProfileService } from '../services/index.js'
import { toClient } from '../utils/converters.js'
import { validateObjectId, toObjectIdOrThrow } from '../utils/common/ids.js'
import { toTRPCError } from '../utils/common/errors.js'
import type { ClientNotification, PaginatedResponse, ClientUserProfilePreferences } from '../types/client.js'

export const notificationRouter = router({
  /**
   * List notifications (alias for list)
   */
  list: protectedProcedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(20),
        unreadOnly: z.boolean().default(false),
      })
    )
    .query(async ({ ctx, input }) => {
      const userId = ctx.session?.user?.id
      if (!userId) throw new Error('User ID required')

      const query: Record<string, unknown> = { userId: toObjectIdOrThrow(userId, 'User') }
      if (input.unreadOnly) {
        query.read = false
      }

      const skip = (input.page - 1) * input.limit
      const [notifications, total] = await Promise.all([
        Notification.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(input.limit)
          .lean(),
        Notification.countDocuments(query),
      ])

      return {
        data: toClient<ClientNotification[]>(notifications),
        pagination: {
          page: input.page,
          limit: input.limit,
          total,
          totalPages: Math.ceil(total / input.limit),
        },
      } as PaginatedResponse<ClientNotification>
    }),

  /**
   * Get unread notification count
   */
  getUnreadCount: protectedProcedure.query(async ({ ctx }) => {
    try {
      const userId = ctx.session?.user?.id
      if (!userId) throw new Error('User ID required')

      const count = await Notification.countDocuments({
        userId: toObjectIdOrThrow(userId, 'User'),
        read: false,
      })

      return { count }
    } catch (error) {
      throw toTRPCError(error as Error)
    }
  }),

  /**
   * Mark a notification as read
   */
  markAsRead: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')

        validateObjectId(input.id, 'Notification')
        const updated = await Notification.findOneAndUpdate(
          { _id: input.id, userId: toObjectIdOrThrow(userId, 'User') },
          { read: true },
          { new: true }
        ).lean()
        
        return updated ? toClient<ClientNotification>(updated) : null
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Mark all notifications as read
   */
  markAllAsRead: protectedProcedure.mutation(async ({ ctx }) => {
    try {
      const userId = ctx.session?.user?.id
      if (!userId) throw new Error('User ID required')

      await Notification.updateMany(
        { userId: toObjectIdOrThrow(userId, 'User'), read: false },
        { read: true }
      )

      return { success: true, message: 'All notifications marked as read' }
    } catch (error) {
      throw toTRPCError(error as Error)
    }
  }),

  /**
   * Delete a notification
   */
  deleteNotification: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')

        validateObjectId(input.id, 'Notification')
        const deleted = await Notification.findOneAndDelete({
          _id: input.id,
          userId: toObjectIdOrThrow(userId, 'User'),
        })

        if (!deleted) {
          return { success: false, message: 'Notification not found' }
        }

        return { success: true, message: 'Notification deleted successfully' }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Delete all notifications
   */
  deleteAllNotifications: protectedProcedure.mutation(async ({ ctx }) => {
    try {
      const userId = ctx.session?.user?.id
      if (!userId) throw new Error('User ID required')

      const result = await Notification.deleteMany({
        userId: toObjectIdOrThrow(userId, 'User'),
      })

      return {
        success: true,
        message: 'All notifications deleted successfully',
        deletedCount: result.deletedCount,
      }
    } catch (error) {
      throw toTRPCError(error as Error)
    }
  }),

  /**
   * Get notification preferences (from user profile)
   */
  getPreferences: protectedProcedure.query(async ({ ctx }) => {
    try {
      const userId = ctx.session?.user?.id
      if (!userId) throw new Error('User ID required')

      const profile = await userProfileService.getProfileByUserId(userId)
      if (!profile) {
        // Return defaults if profile doesn't exist
        return {
          emailNotifications: true,
          pushNotifications: true,
        } as ClientUserProfilePreferences
      }

      return profile.preferences
    } catch (error) {
      throw toTRPCError(error as Error)
    }
  }),

  /**
   * Update notification preferences (uses userProfileService)
   */
  updatePreferences: protectedProcedure
    .input(
      z.object({
        emailNotifications: z.boolean().optional(),
        pushNotifications: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')

        const updated = await userProfileService.updatePreferences(userId, input)
        return updated.preferences
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get WebSocket subscription info for real-time notifications.
   * Client should connect to wsPath with access token (query ?token=... or Authorization: Bearer ...)
   * to receive push notifications. Server broadcasts to user channel on new notifications.
   */
  subscribe: protectedProcedure.query(async ({ ctx }) => {
    const baseUrl = process.env.APP_URL || 'http://localhost:3000'
    const wsPath = '/ws'
    return {
      wsUrl: `${baseUrl.replace(/^http/, 'ws')}${wsPath}`,
      wsPath,
      message:
        'Connect with access token as query param ?token=YOUR_ACCESS_TOKEN or Authorization: Bearer YOUR_ACCESS_TOKEN to receive real-time notifications. Send { type: "subscribe", payload: { channel: "notifications" } } to subscribe to notification events.',
    }
  }),
})

