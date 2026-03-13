/**
 * Message Router
 * Direct messaging: send, conversations, thread, mark read, delete
 */

import { z } from 'zod'
import { protectedProcedure, router } from '../trpc/procedures.js'
import { messageService } from '../services/index.js'
import { toTRPCError } from '../utils/common/errors.js'
import { PAGINATION } from '../utils/common/constants.js'
import { SendMessageInput } from '../services/messageService.js'

export const messageRouter = router({
  sendMessage: protectedProcedure
    .input(
      z.object({
        recipientId: z.string(),
        subject: z.string().max(200).optional(),
        content: z.string().min(1).max(10000),
        relatedSubmissionId: z.string().optional(),
        relatedReviewId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        return await messageService.sendMessage(userId, input as SendMessageInput)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  getConversations: protectedProcedure
    .input(
      z.object({
        page: z.number().min(1).default(PAGINATION.DEFAULT_PAGE),
        limit: z.number().min(1).max(PAGINATION.MAX_LIMIT).default(PAGINATION.DEFAULT_LIMIT),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        return await messageService.getConversations(userId, input.page, input.limit)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  getConversation: protectedProcedure
    .input(
      z.object({
        otherUserId: z.string(),
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        return await messageService.getConversation(
          userId,
          input.otherUserId,
          input.page,
          input.limit
        )
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  markAsRead: protectedProcedure
    .input(z.object({ messageId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        await messageService.markAsRead(input.messageId, userId)
        return { success: true }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  getUnreadCount: protectedProcedure.query(async ({ ctx }) => {
    try {
      const userId = ctx.session?.user?.id
      if (!userId) throw new Error('User ID required')
      return await messageService.getUnreadCount(userId)
    } catch (error) {
      throw toTRPCError(error as Error)
    }
  }),

  deleteMessage: protectedProcedure
    .input(z.object({ messageId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        await messageService.deleteMessage(input.messageId, userId)
        return { success: true }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),
})
