/**
 * Achievement Router
 * Handles achievement-related procedures
 */

import { z } from 'zod'
import { publicProcedure, protectedProcedure, router } from '../trpc/procedures.js'
import { achievementService } from '../services/index.js'
import { toTRPCError } from '../utils/common/errors.js'
import { toClient } from '../utils/converters.js'
import type { ClientAchievement, ClientUserAchievement } from '../types/client.js'

export const achievementRouter = router({
  /**
   * Get all achievements
   */
  getAllAchievements: publicProcedure
    .input(
      z
        .object({
          category: z
            .enum(['reviews', 'submissions', 'points', 'streak', 'quality'])
            .optional(),
        })
        .optional()
    )
    .query(async ({ input }) => {
      try {
        const achievements = await achievementService.getAllAchievements(input?.category)
        return toClient<ClientAchievement[]>(achievements)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get achievement by ID
   */
  getAchievementById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      try {
        const achievement = await achievementService.getAchievementById(input.id)
        if (!achievement) {
          throw new Error('Achievement not found')
        }
        return toClient<ClientAchievement>(achievement)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get user's achievements
   */
  getUserAchievements: publicProcedure
    .input(z.object({ userId: z.string() }))
    .query(async ({ input }) => {
      try {
        const userAchievements = await achievementService.getUserAchievements(input.userId)
        return toClient<ClientUserAchievement[]>(userAchievements)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get user's unlocked achievements
   */
  getUnlockedAchievements: protectedProcedure
    .input(z.object({ userId: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      try {
        const userId = input.userId || ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }
        const userAchievements = await achievementService.getUserAchievements(userId)
        return toClient<ClientUserAchievement[]>(userAchievements)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get user's locked achievements
   */
  getLockedAchievements: protectedProcedure
    .input(z.object({ userId: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      try {
        const userId = input.userId || ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }
        const achievements = await achievementService.getLockedAchievements(userId)
        return toClient<ClientAchievement[]>(achievements)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get achievement progress for a user
   */
  getAchievementProgress: protectedProcedure
    .input(
      z.object({
        achievementId: z.string(),
        userId: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const userId = input.userId || ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }
        return await achievementService.getAchievementProgress(userId, input.achievementId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Manually trigger achievement check for user
   */
  checkAchievements: protectedProcedure
    .input(z.object({ userId: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = input.userId || ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }
        const unlocked = await achievementService.checkAchievements(userId)
        return toClient<ClientUserAchievement[]>(unlocked)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),
})
