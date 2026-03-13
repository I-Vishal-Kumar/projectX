import { z } from 'zod'
import { protectedProcedure, router } from '../trpc/procedures.js'
import { scoringService } from '../services/index.js'
import { PointTransaction, WeeklyLeaderboard } from '../db/models/index.js'
import { toObjectIdOrThrow } from '../utils/common/ids.js'
import { toTRPCError, NotFoundError, AuthorizationError } from '../utils/common/errors.js'

export const pointsRouter = router({
  getUserPoints: protectedProcedure
    .input(z.object({ userId: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      const userId = input.userId || ctx.session?.user?.id
      if (!userId) throw new Error('User ID required')
      return scoringService.getUserPoints(userId)
    }),

  getTransactions: protectedProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      const userId = input.userId || ctx.session?.user?.id
      if (!userId) throw new Error('User ID required')
      return scoringService.getTransactions(userId, input.limit)
    }),

  /**
   * Get points breakdown by category
   */
  getPointsBreakdown: protectedProcedure
    .input(z.object({ userId: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      const userId = input.userId || ctx.session?.user?.id
      if (!userId) throw new Error('User ID required')
      return scoringService.getPointsBreakdown(userId)
    }),

  /**
   * Get user's current rank in leaderboard
   */
  getRank: protectedProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        category: z.enum(['top_reviewers', 'most_improved', 'most_active', 'highest_rated']).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const userId = input.userId || ctx.session?.user?.id
      if (!userId) throw new Error('User ID required')
      const category = input.category || 'top_reviewers'
      return scoringService.getRank(userId, category)
    }),

  /**
   * Get a specific point transaction by ID
   */
  getTransactionById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')

        const transaction = await PointTransaction.findById(input.id).lean()
        if (!transaction) throw new NotFoundError('PointTransaction')

        // Ownership check
        const txUserId = transaction.userId?.toString()
        if (txUserId !== userId) {
          throw new AuthorizationError('You can only view your own transactions')
        }

        return transaction
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get ranking history across past weeks
   * Shows how the user's rank has changed over time
   */
  getRankingHistory: protectedProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        category: z.enum(['top_reviewers', 'most_improved', 'most_active', 'highest_rated']).default('top_reviewers'),
        weeks: z.number().min(1).max(52).default(12),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const userId = input.userId || ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        const userOid = toObjectIdOrThrow(userId, 'User')

        // Find leaderboard entries containing this user for the given category
        const leaderboards = await WeeklyLeaderboard.find({
          category: input.category,
        })
          .sort({ year: -1, week: -1 })
          .limit(input.weeks)
          .lean()

        const history = leaderboards.map((lb: any) => {
          const userRanking = lb.rankings?.find(
            (r: any) => r.userId?.toString() === userId
          )

          return {
            week: lb.week,
            year: lb.year,
            periodStart: lb.periodStart,
            periodEnd: lb.periodEnd,
            rank: userRanking?.rank ?? null,
            score: userRanking?.score ?? null,
            change: userRanking?.change ?? null,
          }
        })

        return history
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Reset weekly points for all users
   * Should be called by a scheduled job (e.g., every Monday at 00:00 UTC)
   * Note: In production, this should be protected and admin-only
   */
  resetWeeklyPoints: protectedProcedure.mutation(async () => {
    return scoringService.resetWeeklyPoints()
  }),
})

