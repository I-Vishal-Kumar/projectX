/**
 * Achievement Service
 * Handles achievement checking, unlocking, and progress tracking
 */

import {
  Achievement,
  UserAchievement,
  UserProfile,
  Points,
  Review,
  Submission,
  ReviewResponse,
  type IAchievement,
  type IUserAchievement,
  type IUserAchievementData,
  type AchievementCategory,
} from '../db/models/index.js'
import { POINTS, ACHIEVEMENT_THRESHOLDS } from '../utils/common/constants.js'
import { toClient } from '../utils/converters.js'
import { toObjectIdOrThrow } from '../utils/common/ids.js'
import { scoringService } from './scoringService.js'
import { getWeekStart, getMonthStart } from '../utils/common/datetime.js'
import type { ClientUser } from '../types/client.js'

export class AchievementService {
  /**
   * Check all achievements for a user
   * Should be called after significant events (review created, submission created, points awarded)
   */
  async checkAchievements(userId: string): Promise<IUserAchievement[]> {
    const unlocked: IUserAchievement[] = []

    // Get all achievements
    const achievements = await Achievement.find().lean<IAchievement[]>()

    for (const achievement of achievements) {
      // Check if already unlocked
      const existing = await UserAchievement.findOne({
        userId: toObjectIdOrThrow(userId, 'User'),
        achievementId: achievement._id,
      }).lean<IUserAchievement>()

      if (existing) {
        continue // Already unlocked
      }

      // Check if achievement requirements are met
      const isUnlocked = await this.evaluateAchievement(userId, achievement)

      if (isUnlocked) {
        const userAchievement = await this.unlockAchievement(userId, achievement._id.toString())
        unlocked.push(userAchievement)
      }
    }

    return unlocked
  }

  /**
   * Check a specific achievement for a user
   */
  async checkAchievement(userId: string, achievementId: string): Promise<IUserAchievement | null> {
    const achievement = await Achievement.findById(achievementId).lean<IAchievement>()
    if (!achievement) {
      return null
    }

    // Check if already unlocked
    const existing = await UserAchievement.findOne({
      userId: toObjectIdOrThrow(userId, 'User'),
      achievementId: toObjectIdOrThrow(achievementId, 'Achievement'),
    }).lean<IUserAchievement>()

    if (existing) {
      return existing
    }

    // Check if requirements are met
    const isUnlocked = await this.evaluateAchievement(userId, achievement)

    if (isUnlocked) {
      return await this.unlockAchievement(userId, achievementId)
    }

    return null
  }

  /**
   * Evaluate if achievement requirements are met
   */
  private async evaluateAchievement(
    userId: string,
    achievement: IAchievement
  ): Promise<boolean> {
    const { type, threshold, timeframe } = achievement.requirements
    const userIdObj = toObjectIdOrThrow(userId, 'User')

    switch (type) {
      case 'total_reviews':
        return this.evaluateTotalReviewsAchievement(userIdObj, threshold, timeframe)

      case 'total_submissions':
        return this.evaluateTotalSubmissionsAchievement(userIdObj, threshold, timeframe)

      case 'points':
        return this.evaluatePointsAchievement(userIdObj, threshold, timeframe)

      case 'streak':
        return this.evaluateStreakAchievement(userIdObj, threshold)

      case 'rating':
        return this.evaluateRatingAchievement(userIdObj, threshold)

      case 'acceptance_rate':
        return this.evaluateAcceptanceRateAchievement(userIdObj, threshold)

      default:
        return false
    }
  }

  /**
   * Evaluate total reviews achievement
   */
  private async evaluateTotalReviewsAchievement(
    userId: any,
    threshold: number,
    timeframe?: string
  ): Promise<boolean> {
    let query: any = { reviewerId: userId, status: 'submitted' }

    if (timeframe === 'weekly') {
      query.createdAt = { $gte: getWeekStart() }
    } else if (timeframe === 'monthly') {
      query.createdAt = { $gte: getMonthStart() }
    }

    const count = await Review.countDocuments(query)
    return count >= threshold
  }

  /**
   * Evaluate total submissions achievement
   */
  private async evaluateTotalSubmissionsAchievement(
    userId: any,
    threshold: number,
    timeframe?: string
  ): Promise<boolean> {
    let query: any = { authorId: userId }

    if (timeframe === 'weekly') {
      query.createdAt = { $gte: getWeekStart() }
    } else if (timeframe === 'monthly') {
      query.createdAt = { $gte: getMonthStart() }
    }

    const count = await Submission.countDocuments(query)
    return count >= threshold
  }

  /**
   * Evaluate points achievement
   */
  private async evaluatePointsAchievement(
    userId: any,
    threshold: number,
    timeframe?: string
  ): Promise<boolean> {
    const points = await Points.findOne({ userId }).lean()
    if (!points) {
      return false
    }

    if (timeframe === 'weekly') {
      return points.weeklyPoints >= threshold
    }

    return points.totalPoints >= threshold
  }

  /**
   * Evaluate streak achievement
   */
  private async evaluateStreakAchievement(userId: any, threshold: number): Promise<boolean> {
    // Get user's activity log (we'll implement ActivityLog later)
    // For now, check recent submissions and reviews
    const weekStart = getWeekStart()
    const recentActivity = await Promise.all([
      Submission.countDocuments({
        authorId: userId,
        createdAt: { $gte: weekStart },
      }),
      Review.countDocuments({
        reviewerId: userId,
        status: 'submitted',
        createdAt: { $gte: weekStart },
      }),
    ])

    // Simple streak check - if user has activity in last 7 days
    const hasRecentActivity = recentActivity[0] > 0 || recentActivity[1] > 0

    // TODO: Implement proper streak tracking with ActivityLog
    // For now, return true if threshold is 3 and has recent activity
    return threshold <= 7 && hasRecentActivity
  }

  /**
   * Evaluate rating achievement
   */
  private async evaluateRatingAchievement(userId: any, threshold: number): Promise<boolean> {
    const profile = await UserProfile.findOne({ userId }).lean()
    if (!profile || !profile.stats?.averageReviewRating) {
      return false
    }

    return profile.stats.averageReviewRating >= threshold
  }

  /**
   * Evaluate acceptance rate achievement
   */
  private async evaluateAcceptanceRateAchievement(
    userId: any,
    threshold: number
  ): Promise<boolean> {
    const profile = await UserProfile.findOne({ userId }).lean()
    if (!profile || !profile.stats?.acceptanceRate) {
      return false
    }

    return profile.stats.acceptanceRate >= threshold
  }

  /**
   * Unlock an achievement for a user
   */
  async unlockAchievement(
    userId: string,
    achievementId: string
  ): Promise<IUserAchievement> {
    const achievement = await Achievement.findById(achievementId).lean()
    if (!achievement) {
      throw new Error('Achievement not found')
    }

    // Check if already unlocked
    const existing = await UserAchievement.findOne({
      userId: toObjectIdOrThrow(userId, 'User'),
      achievementId: toObjectIdOrThrow(achievementId, 'Achievement'),
    })

    if (existing) {
      return existing
    }

    // Create user achievement
    const userAchievement = new UserAchievement({
      userId: toObjectIdOrThrow(userId, 'User'),
      achievementId: toObjectIdOrThrow(achievementId, 'Achievement'),
      unlockedAt: new Date(),
    })

    await userAchievement.save()

    // Award points for unlocking achievement
    await scoringService.awardPoints(
      userId,
      achievement.pointsReward,
      'review', // Using 'review' type for now, could add 'achievement' type
      achievementId,
      `Achievement unlocked: ${achievement.name}`
    )

    // Update user profile achievements array
    await UserProfile.findOneAndUpdate(
      { userId: toObjectIdOrThrow(userId, 'User') },
      { $addToSet: { achievements: achievement._id } }
    )

    // Broadcast achievement unlock via WebSocket
    try {
      const { WebSocketHandlers } = await import('../websocket/handlers.js')
      WebSocketHandlers.broadcastAchievementUnlocked(userId, {
        achievementId: achievement._id.toString(),
        name: achievement.name,
        points: achievement.pointsReward,
      })
    } catch (error) {
      // WebSocket might not be initialized, ignore
      console.warn('WebSocket broadcast failed:', error)
    }

    // Queue achievement email
    try {
      const { emailQueue } = await import('../jobs/queues.js')
      const { User } = await import('../db/models/index.js')
      const user = await User.findById(userId).lean()
      if (user) {
        await emailQueue.add('send-achievement-email', {
          email: user.email,
          name: user.name,
          achievement: {
            name: achievement.name,
            description: achievement.description,
            points: achievement.pointsReward,
          },
        })
      }
    } catch (error) {
      // Email queue failed, but achievement is still unlocked
      console.warn('Failed to queue achievement email:', error)
    }

    return userAchievement
  }

  /**
   * Get achievement progress for a user
   */
  async getAchievementProgress(
    userId: string,
    achievementId: string
  ): Promise<{ progress: number; unlocked: boolean; unlockedAt?: Date }> {
    const achievement = await Achievement.findById(achievementId).lean()
    if (!achievement) {
      throw new Error('Achievement not found')
    }

    // Check if unlocked
    const userAchievement = await UserAchievement.findOne({
      userId: toObjectIdOrThrow(userId, 'User'),
      achievementId: toObjectIdOrThrow(achievementId, 'Achievement'),
    }).lean()

    if (userAchievement) {
      return {
        progress: 100,
        unlocked: true,
        unlockedAt: userAchievement.unlockedAt,
      }
    }

    // Calculate current progress
    const { type, threshold, timeframe } = achievement.requirements
    const userIdObj = toObjectIdOrThrow(userId, 'User')
    let current = 0

    switch (type) {
      case 'total_reviews': {
        let query: any = { reviewerId: userIdObj, status: 'submitted' }
        if (timeframe === 'weekly') {
          query.createdAt = { $gte: getWeekStart() }
        } else if (timeframe === 'monthly') {
          query.createdAt = { $gte: getMonthStart() }
        }
        current = await Review.countDocuments(query)
        break
      }

      case 'total_submissions': {
        let query: any = { authorId: userIdObj }
        if (timeframe === 'weekly') {
          query.createdAt = { $gte: getWeekStart() }
        } else if (timeframe === 'monthly') {
          query.createdAt = { $gte: getMonthStart() }
        }
        current = await Submission.countDocuments(query)
        break
      }

      case 'points': {
        const points = await Points.findOne({ userId: userIdObj }).lean()
        if (points) {
          current = timeframe === 'weekly' ? points.weeklyPoints : points.totalPoints
        }
        break
      }

      case 'rating': {
        const profile = await UserProfile.findOne({ userId: userIdObj }).lean()
        if (profile?.stats?.averageReviewRating) {
          current = profile.stats.averageReviewRating
        }
        break
      }

      case 'acceptance_rate': {
        const profile = await UserProfile.findOne({ userId: userIdObj }).lean()
        if (profile?.stats?.acceptanceRate) {
          current = profile.stats.acceptanceRate
        }
        break
      }

      default:
        current = 0
    }

    const progress = Math.min(100, Math.round((current / threshold) * 100))

    return {
      progress,
      unlocked: false,
    }
  }

  /**
   * Get all achievements
   */
  async getAllAchievements(category?: AchievementCategory): Promise<IAchievement[]> {
    const query = category ? { category } : {}
    return Achievement.find(query).sort({ category: 1, rarity: 1, name: 1 }).lean<IAchievement[]>()
  }

  /**
   * Get achievement by ID
   */
  async getAchievementById(achievementId: string): Promise<IAchievement | null> {
    return Achievement.findById(achievementId).lean<IAchievement>()
  }

  /**
   * Get user's unlocked achievements
   */
  async getUserAchievements(userId: string): Promise<IUserAchievementData[]> {
    return UserAchievement.find({ userId: toObjectIdOrThrow(userId, 'User') })
      .populate('achievementId')
      .sort({ unlockedAt: -1 })
      .lean<IUserAchievementData[]>()
  }

  /**
   * Get user's locked achievements
   */
  async getLockedAchievements(userId: string): Promise<IAchievement[]> {
    const unlockedAchievements = await UserAchievement.find({
      userId: toObjectIdOrThrow(userId, 'User'),
    })
      .select('achievementId')
      .lean()

    const unlockedIds = unlockedAchievements.map((ua) => ua.achievementId)

    const achivements = await Achievement.find({
      _id: { $nin: unlockedIds },
    })
      .sort({ category: 1, rarity: 1, name: 1 })
      .lean()
    
    return achivements as unknown as IAchievement[]
  }
}

export const achievementService = new AchievementService()
