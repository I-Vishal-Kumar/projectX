import { z } from 'zod'
import { publicProcedure, protectedProcedure, router } from '../trpc/procedures.js'
import { Points, Review, Submission, ReviewResponse, UserProfile, User } from '../db/models/index.js'
import { ReviewStatus } from '../types/enums.js'
import { getWeekStart, getWeekNumber } from '../utils/common/datetime.js'
import { toClient } from '../utils/converters.js'
import { leaderboardService } from '../services/index.js'
import { toTRPCError } from '../utils/common/errors.js'
import type { ClientUser } from '../types/client.js'

interface LeaderboardUser {
  user: ClientUser
  score: number
  metadata?: Record<string, any>
}

export const leaderboardRouter = router({
  getTopReviewers: publicProcedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(10),
      })
    )
    .query(async ({ ctx, input }) => {
      const skip = (input.page - 1) * input.limit
      const [points, total] = await Promise.all([
        Points.find()
          .populate('userId', 'name email avatar')
          .sort({ reviewPoints: -1 })
          .skip(skip)
          .limit(input.limit)
          .lean(),
        Points.countDocuments(),
      ])

      return {
        users: points.map((p) => ({
          user: toClient<ClientUser>(p.userId),
          score: p.reviewPoints,
          metadata: { totalPoints: p.totalPoints },
        })),
        pagination: {
          page: input.page,
          limit: input.limit,
          total,
          totalPages: Math.ceil(total / input.limit),
        },
      }
    }),

  getMostImproved: publicProcedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(10),
      })
    )
    .query(async ({ ctx, input }) => {
      const weekStart = getWeekStart()
      const skip = (input.page - 1) * input.limit

      // Get users with accepted reviews (improvement indicator)
      const acceptedResponses = await ReviewResponse.find({
        action: 'accepted',
        createdAt: { $gte: weekStart },
      })
        .populate('authorId', 'name email avatar')
        .lean()

      // Group by user and count
      const userScores = new Map<string, { user: any; score: number; acceptedCount: number }>()

      for (const response of acceptedResponses) {
        const authorId = (response.authorId as any)._id?.toString() || (response.authorId as any).toString()
        if (!userScores.has(authorId)) {
          userScores.set(authorId, {
            user: response.authorId,
            score: 0,
            acceptedCount: 0,
          })
        }
        const entry = userScores.get(authorId)!
        entry.acceptedCount++
        entry.score = entry.acceptedCount * 10 // Score based on accepted suggestions
      }

      // Get weekly points for additional scoring
      const weeklyPoints = await Points.find({
        weeklyPoints: { $gt: 0 },
        lastUpdated: { $gte: weekStart },
      })
        .populate('userId', 'name email avatar')
        .lean()

      for (const point of weeklyPoints) {
        const userId = (point.userId as any)._id?.toString() || (point.userId as any).toString()
        if (!userScores.has(userId)) {
          userScores.set(userId, {
            user: point.userId,
            score: 0,
            acceptedCount: 0,
          })
        }
        const entry = userScores.get(userId)!
        entry.score += point.weeklyPoints
      }

      const sortedUsers = Array.from(userScores.values())
        .sort((a, b) => b.score - a.score)
        .slice(skip, skip + input.limit)

      return {
        users: sortedUsers.map((entry) => ({
          user: toClient<ClientUser>(entry.user),
          score: entry.score,
          metadata: { acceptedCount: entry.acceptedCount },
        })),
        pagination: {
          page: input.page,
          limit: input.limit,
          total: userScores.size,
          totalPages: Math.ceil(userScores.size / input.limit),
        },
      }
    }),

  getMostActive: publicProcedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(10),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const startDate = input.startDate ? new Date(input.startDate) : getWeekStart()
      const endDate = input.endDate ? new Date(input.endDate) : new Date()
      const skip = (input.page - 1) * input.limit

      const dateFilter = {
        createdAt: {
          $gte: startDate,
          $lte: endDate,
        },
      }

      // Count submissions and reviews per user
      const [submissions, reviews] = await Promise.all([
        Submission.find(dateFilter).select('authorId').lean(),
        Review.find({
          ...dateFilter,
          status: ReviewStatus.SUBMITTED,
        })
          .select('reviewerId')
          .lean(),
      ])

      const userActivity = new Map<string, { user: any; score: number; submissions: number; reviews: number }>()

      // Count submissions
      for (const submission of submissions) {
        const authorId = submission.authorId.toString()
        if (!userActivity.has(authorId)) {
          userActivity.set(authorId, {
            user: submission.authorId,
            score: 0,
            submissions: 0,
            reviews: 0,
          })
        }
        const entry = userActivity.get(authorId)!
        entry.submissions++
        entry.score++
      }

      // Count reviews
      for (const review of reviews) {
        const reviewerId = review.reviewerId.toString()
        if (!userActivity.has(reviewerId)) {
          userActivity.set(reviewerId, {
            user: review.reviewerId,
            score: 0,
            submissions: 0,
            reviews: 0,
          })
        }
        const entry = userActivity.get(reviewerId)!
        entry.reviews++
        entry.score++
      }

      const sortedUsers = Array.from(userActivity.values())
        .sort((a, b) => b.score - a.score)
        .slice(skip, skip + input.limit)

      // Populate user data
      const userIds = sortedUsers.map((u) => u.user)
      const users = await User.find({
        _id: { $in: userIds },
      })
        .select('name email avatar')
        .lean()

      const userMap = new Map(users.map((u: any) => [u._id.toString(), u]))

      return {
        users: sortedUsers.map((entry) => ({
          user: toClient<ClientUser>(userMap.get(entry.user.toString()) || entry.user),
          score: entry.score,
          metadata: {
            submissions: entry.submissions,
            reviews: entry.reviews,
          },
        })),
        pagination: {
          page: input.page,
          limit: input.limit,
          total: userActivity.size,
          totalPages: Math.ceil(userActivity.size / input.limit),
        },
      }
    }),

  getHighestRated: publicProcedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(10),
      })
    )
    .query(async ({ ctx, input }) => {
      const skip = (input.page - 1) * input.limit

      // Get profiles with reviews and ratings
      const profiles = await UserProfile.find({
        'stats.totalReviews': { $gt: 0 },
        'stats.averageReviewRating': { $gt: 0 },
      })
        .populate('userId', 'name email avatar')
        .sort({ 'stats.averageReviewRating': -1, 'stats.totalReviews': -1 })
        .skip(skip)
        .limit(input.limit)
        .lean()

      const total = await UserProfile.countDocuments({
        'stats.totalReviews': { $gt: 0 },
        'stats.averageReviewRating': { $gt: 0 },
      })

      return {
        users: profiles.map((profile: any) => ({
          user: toClient<ClientUser>(profile.userId),
          score: profile.stats.averageReviewRating * profile.stats.totalReviews,
          metadata: {
            averageRating: profile.stats.averageReviewRating,
            totalReviews: profile.stats.totalReviews,
          },
        })),
        pagination: {
          page: input.page,
          limit: input.limit,
          total,
          totalPages: Math.ceil(total / input.limit),
        },
      }
    }),

  /**
   * Get weekly leaderboard (pre-computed)
   */
  getWeeklyLeaderboard: publicProcedure
    .input(
      z.object({
        category: z.enum(['top_reviewers', 'most_improved', 'most_active', 'highest_rated']),
        week: z.number().min(1).max(53).optional(),
        year: z.number().optional(),
      })
    )
    .query(async ({ input }) => {
      try {
        return await leaderboardService.getWeeklyLeaderboard(
          input.category,
          input.week,
          input.year
        )
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get leaderboard history for a category
   */
  getLeaderboardHistory: publicProcedure
    .input(
      z.object({
        category: z.enum(['top_reviewers', 'most_improved', 'most_active', 'highest_rated']),
        limit: z.number().min(1).max(52).default(10),
      })
    )
    .query(async ({ input }) => {
      try {
        return await leaderboardService.getLeaderboardHistory(input.category, input.limit)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get current user's position in a category (weekly)
   */
  getMyPosition: protectedProcedure
    .input(
      z.object({
        category: z.enum(['top_reviewers', 'most_improved', 'most_active', 'highest_rated']),
        week: z.number().min(1).max(53).optional(),
        year: z.number().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        return await leaderboardService.getMyPosition(
          userId,
          input.category,
          input.week,
          input.year
        )
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get weekly rankings with pagination
   */
  getWeeklyRankings: publicProcedure
    .input(
      z.object({
        category: z.enum(['top_reviewers', 'most_improved', 'most_active', 'highest_rated']),
        week: z.number().min(1).max(53).optional(),
        year: z.number().optional(),
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(20),
      })
    )
    .query(async ({ input }) => {
      try {
        return await leaderboardService.getWeeklyRankings(
          input.category,
          input.page,
          input.limit,
          input.week,
          input.year
        )
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get all-time leaderboard by category
   */
  getAllTimeLeaderboard: publicProcedure
    .input(
      z.object({
        category: z.enum(['top_reviewers', 'most_improved', 'most_active', 'highest_rated']),
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(20),
      })
    )
    .query(async ({ input }) => {
      try {
        return await leaderboardService.getAllTimeLeaderboard(
          input.category,
          input.page,
          input.limit
        )
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get user's rank trend over last N weeks
   */
  getLeaderboardTrend: protectedProcedure
    .input(
      z.object({
        category: z.enum(['top_reviewers', 'most_improved', 'most_active', 'highest_rated']),
        weeks: z.number().min(1).max(52).default(8),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        return await leaderboardService.getLeaderboardTrend(
          userId,
          input.category,
          input.weeks
        )
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Compute weekly leaderboard (admin/manual trigger)
   */
  computeWeeklyLeaderboard: publicProcedure
    .input(
      z.object({
        category: z.enum(['top_reviewers', 'most_improved', 'most_active', 'highest_rated']),
        week: z.number().min(1).max(53).optional(),
        year: z.number().optional(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        return await leaderboardService.computeWeeklyLeaderboard(
          input.category,
          input.week,
          input.year
        )
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),
})

