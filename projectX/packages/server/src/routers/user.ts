import { z } from 'zod'
import { publicProcedure, protectedProcedure, router } from '../trpc/procedures.js'
import { User, Submission, Review, PointTransaction, UserAchievement } from '../db/models/index.js'
import { userProfileService, fileService, followService, authService, achievementService, searchService } from '../services/index.js'
import { bioSchema, skillsSchema } from '../utils/common/validation.js'
import { toTRPCError } from '../utils/common/errors.js'
import { toObjectIdOrThrow } from '../utils/common/ids.js'

export const userRouter = router({
  getProfile: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      return User.findById(input.id).lean()
    }),

  getStats: protectedProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const userId = input.userId || ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')

        const startDate = input.startDate ? new Date(input.startDate) : undefined
        const endDate = input.endDate ? new Date(input.endDate) : undefined
        return await userProfileService.getStats(userId, { startDate, endDate })
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get my profile (current user's profile)
   */
  getMyProfile: protectedProcedure.query(async ({ ctx }) => {
    try {
      const userId = ctx.session?.user?.id
      if (!userId) {
        throw new Error('User ID required')
      }

      const profile = await userProfileService.getProfileByUserId(userId)
      if (!profile) {
        // Create default profile if it doesn't exist
        await userProfileService.getOrCreateProfile(userId)
        const newProfile = await userProfileService.getProfileByUserId(userId)
        return newProfile
      }

      return profile
    } catch (error) {
      throw toTRPCError(error as Error)
    }
  }),

  /**
   * Get user profile by user ID
   */
  getUserProfile: publicProcedure
    .input(z.object({ userId: z.string() }))
    .query(async ({ input }) => {
      try {
        return await userProfileService.getProfileByUserId(input.userId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Update user profile
   */
  updateProfile: protectedProcedure
    .input(
      z.object({
        bio: z.string().max(500).trim().optional(),
        skills: skillsSchema.optional(),
        expertise: skillsSchema.optional(),
        location: z.string().max(100).trim().optional(),
        website: z.string().url().optional().or(z.literal('')),
        githubUrl: z.string().url().optional().or(z.literal('')),
        linkedinUrl: z.string().url().optional().or(z.literal('')),
        twitterUrl: z.string().url().optional().or(z.literal('')),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        // Convert empty strings to undefined
        const updateInput = {
          ...(input.bio !== undefined && { bio: input.bio }),
          ...(input.skills !== undefined && { skills: input.skills }),
          ...(input.expertise !== undefined && { expertise: input.expertise }),
          ...(input.location !== undefined && { location: input.location }),
          ...(input.website && input.website !== '' && { website: input.website }),
          ...(input.githubUrl && input.githubUrl !== '' && { githubUrl: input.githubUrl }),
          ...(input.linkedinUrl && input.linkedinUrl !== '' && { linkedinUrl: input.linkedinUrl }),
          ...(input.twitterUrl && input.twitterUrl !== '' && { twitterUrl: input.twitterUrl }),
        }

        return await userProfileService.updateProfile(userId, updateInput as typeof input)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Update user preferences
   */
  updatePreferences: protectedProcedure
    .input(
      z.object({
        emailNotifications: z.boolean().optional(),
        pushNotifications: z.boolean().optional(),
        publicProfile: z.boolean().optional(),
        showEmail: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        return await userProfileService.updatePreferences(userId, input)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Update user avatar
   * Note: File upload should be handled via a separate API route (multipart/form-data)
   * This procedure accepts the avatar URL after upload
   */
  updateAvatar: protectedProcedure
    .input(
      z.object({
        avatarUrl: z.string().url(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        // Update user avatar
        const user = await User.findByIdAndUpdate(
          userId,
          { avatar: input.avatarUrl },
          { new: true }
        ).lean()

        if (!user) {
          throw new Error('User not found')
        }

        return { avatar: input.avatarUrl }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Follow a user
   */
  followUser: protectedProcedure
    .input(z.object({ followingId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        await followService.follow(userId, input.followingId)
        return { success: true }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Unfollow a user
   */
  unfollowUser: protectedProcedure
    .input(z.object({ followingId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        await followService.unfollow(userId, input.followingId)
        return { success: true }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get followers of a user
   */
  getFollowers: publicProcedure
    .input(
      z.object({
        userId: z.string(),
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(20),
      })
    )
    .query(async ({ input }) => {
      try {
        return await followService.getFollowers(input.userId, input.page, input.limit)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get users that a user is following
   */
  getFollowing: publicProcedure
    .input(
      z.object({
        userId: z.string(),
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(20),
      })
    )
    .query(async ({ input }) => {
      try {
        return await followService.getFollowing(input.userId, input.page, input.limit)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Check if current user is following another user
   */
  isFollowing: protectedProcedure
    .input(z.object({ followingId: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        return await followService.isFollowing(userId, input.followingId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Update account settings (email, username)
   */
  updateSettings: protectedProcedure
    .input(
      z.object({
        email: z.string().email().optional(),
        name: z.string().min(1).max(100).trim().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        return await authService.updateSettings(userId, input)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Delete account (soft-delete: anonymize user and remove profile)
   */
  deleteAccount: protectedProcedure.mutation(async ({ ctx }) => {
    try {
      const userId = ctx.session?.user?.id
      if (!userId) throw new Error('User ID required')
      await authService.deleteAccount(userId)
      return { success: true }
    } catch (error) {
      throw toTRPCError(error as Error)
    }
  }),

  /**
   * Get activity timeline for a user
   * Merges submissions, reviews, point transactions, and achievements into chronological order
   */
  getActivityTimeline: protectedProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(50).default(20),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const userId = input.userId || ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        const userOid = toObjectIdOrThrow(userId, 'User')
        const limit = input.limit
        const skip = (input.page - 1) * limit

        // Fetch recent items from each source in parallel
        const [submissions, reviews, transactions, achievements] = await Promise.all([
          Submission.find({ authorId: userOid })
            .select('title language status createdAt')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
          Review.find({ reviewerId: userOid })
            .select('submissionId rating status createdAt')
            .populate('submissionId', 'title')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
          PointTransaction.find({ userId: userOid })
            .select('amount type description createdAt')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
          UserAchievement.find({ userId: userOid })
            .populate('achievementId', 'name description icon rarity')
            .sort({ unlockedAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        ])

        // Merge into a single timeline
        const timeline = [
          ...submissions.map((s: any) => ({
            type: 'submission' as const,
            id: s._id.toString(),
            title: s.title,
            language: s.language,
            status: s.status,
            timestamp: s.createdAt,
          })),
          ...reviews.map((r: any) => ({
            type: 'review' as const,
            id: r._id.toString(),
            submissionTitle: (r.submissionId as any)?.title || 'Unknown',
            rating: r.rating,
            status: r.status,
            timestamp: r.createdAt,
          })),
          ...transactions.map((t: any) => ({
            type: 'points' as const,
            id: t._id.toString(),
            amount: t.amount,
            transactionType: t.type,
            description: t.description,
            timestamp: t.createdAt,
          })),
          ...achievements.map((a: any) => ({
            type: 'achievement' as const,
            id: a._id.toString(),
            achievement: a.achievementId,
            timestamp: a.unlockedAt,
          })),
        ]

        // Sort chronologically (newest first) and take the requested limit
        timeline.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

        return timeline.slice(0, limit)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get skill breakdown for a user
   * Aggregates submission/review data by language
   */
  getSkillBreakdown: publicProcedure
    .input(z.object({ userId: z.string() }))
    .query(async ({ input }) => {
      try {
        const userOid = toObjectIdOrThrow(input.userId, 'User')

        // Aggregate submissions by language
        const submissionStats = await Submission.aggregate([
          { $match: { authorId: userOid } },
          {
            $group: {
              _id: '$language',
              submissionsCount: { $sum: 1 },
            },
          },
        ])

        // Aggregate reviews by submission language
        const reviewStats = await Review.aggregate([
          { $match: { reviewerId: userOid } },
          {
            $lookup: {
              from: 'submissions',
              localField: 'submissionId',
              foreignField: '_id',
              as: 'submission',
            },
          },
          { $unwind: '$submission' },
          {
            $group: {
              _id: '$submission.language',
              reviewsCount: { $sum: 1 },
              averageRating: { $avg: '$rating' },
            },
          },
        ])

        // Merge into a single skill map
        const skillMap = new Map<string, { submissionsCount: number; reviewsCount: number; averageRating: number | null }>()

        for (const s of submissionStats) {
          skillMap.set(s._id, {
            submissionsCount: s.submissionsCount,
            reviewsCount: 0,
            averageRating: null,
          })
        }

        for (const r of reviewStats) {
          const existing = skillMap.get(r._id)
          if (existing) {
            existing.reviewsCount = r.reviewsCount
            existing.averageRating = r.averageRating
          } else {
            skillMap.set(r._id, {
              submissionsCount: 0,
              reviewsCount: r.reviewsCount,
              averageRating: r.averageRating,
            })
          }
        }

        return Array.from(skillMap.entries()).map(([language, stats]) => ({
          language,
          ...stats,
          averageRating: stats.averageRating ? Math.round(stats.averageRating * 100) / 100 : null,
        }))
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get achievements for a user
   */
  getAchievements: publicProcedure
    .input(z.object({ userId: z.string() }))
    .query(async ({ input }) => {
      try {
        return await achievementService.getUserAchievements(input.userId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Search users by query (name, skills, etc.)
   */
  searchUsers: publicProcedure
    .input(
      z.object({
        query: z.string().min(1).max(200),
        role: z.string().optional(),
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(20),
      })
    )
    .query(async ({ input }) => {
      try {
        const filters: { role?: string } = {}
        if (input.role) filters.role = input.role
        return await searchService.searchUsers(input.query, filters, input.page, input.limit)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),
})

