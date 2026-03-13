/**
 * Review Queue Router
 * Handles review queue/marketplace operations
 */

import { z } from 'zod'
import { publicProcedure, protectedProcedure, router } from '../trpc/procedures.js'
import { queueService } from '../services/index.js'
import { toTRPCError } from '../utils/common/errors.js'

export const reviewQueueRouter = router({
  /**
   * List available reviews in the queue (marketplace)
   */
  listAvailable: publicProcedure
    .input(
      z.object({
        difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
        minPointsReward: z.number().min(0).optional(),
        maxEstimatedTime: z.number().min(1).optional(),
        requiredSkills: z.array(z.string()).optional(),
        priority: z.enum(['low', 'medium', 'high']).optional(),
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(20),
      })
    )
    .query(async ({ input }) => {
      try {
        const { page, limit, ...filters } = input
        return await queueService.listAvailable(filters, page, limit)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Claim a review from the queue
   */
  claim: protectedProcedure
    .input(
      z.object({
        queueId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        return await queueService.claimReview(input.queueId, userId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Release a claimed review back to the queue
   */
  release: protectedProcedure
    .input(
      z.object({
        queueId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        return await queueService.releaseReview(input.queueId, userId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get my claimed reviews
   */
  getMyClaimed: protectedProcedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(20),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        return await queueService.getMyClaimed(userId, input.page, input.limit)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get queue statistics (counts by status, average wait time)
   */
  getQueueStats: publicProcedure.query(async () => {
    try {
      return await queueService.getQueueStats()
    } catch (error) {
      throw toTRPCError(error as Error)
    }
  }),

  /**
   * Get estimated wait time for queue (optionally by priority/difficulty)
   */
  getWaitTime: publicProcedure
    .input(
      z.object({
        priority: z.enum(['low', 'medium', 'high']).optional(),
        difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
      })
    )
    .query(async ({ input }) => {
      try {
        return await queueService.getWaitTime(input)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get queue position for a submission (author only)
   */
  getQueuePosition: protectedProcedure
    .input(z.object({ submissionId: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        return await queueService.getQueuePosition(input.submissionId, userId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Find matching reviews for current user based on their skills
   */
  findMatching: protectedProcedure
    .input(
      z.object({
        difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
        minPointsReward: z.number().min(0).optional(),
        maxEstimatedTime: z.number().min(1).optional(),
        requiredSkills: z.array(z.string()).optional(),
        priority: z.enum(['low', 'medium', 'high']).optional(),
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(20),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        const { page, limit, ...filters } = input
        return await queueService.findMatchingReviews(userId, filters, page, limit)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),
})
