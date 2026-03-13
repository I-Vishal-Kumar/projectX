import { Points, PointTransaction } from '../db/models/index.js'
import {
  PointTransactionType,
  type PointTransactionTypeType,
} from '../types/enums.js'
import { toClient } from '../utils/converters.js'
import { toObjectIdOrThrow } from '../utils/common/ids.js'
import type {
  ClientPoints,
  ClientPointTransaction,
} from '../types/client.js'

export class ScoringService {
  async awardPoints(
    userId: string,
    amount: number,
    type: PointTransactionTypeType,
    relatedId?: string,
    description?: string
  ): Promise<{ points: ClientPoints; transaction: ClientPointTransaction }> {
    const userIdObj = toObjectIdOrThrow(userId, 'User')

    // Create transaction
    const transaction = new PointTransaction({
      userId: userIdObj,
      amount,
      type,
      relatedId,
      description,
    })
    await transaction.save()

    // Update or create points document
    let points = await Points.findOne({ userId: userIdObj })
    if (!points) {
      points = new Points({ userId: userIdObj })
    }

    // Update points based on type
    points.totalPoints += amount
    if (type === 'review' || type === 'acceptance') {
      points.reviewPoints += amount
    } else if (type === 'submission') {
      points.submissionPoints += amount
    }
    points.weeklyPoints += amount
    points.lastUpdated = new Date()

    await points.save()

    const populatedPoints = await Points.findOne({ userId: userIdObj })
      .populate('userId', 'name email avatar')
      .lean()

    // Broadcast points update via WebSocket
    try {
      const { WebSocketHandlers } = await import('../websocket/handlers.js')
      WebSocketHandlers.broadcastPointsUpdate(userId, {
        amount,
        newTotal: points.totalPoints,
        reason: description || `Points awarded for ${type}`,
      })
    } catch (error) {
      // WebSocket might not be initialized, ignore
      console.warn('WebSocket broadcast failed:', error)
    }

    return {
      points: toClient<ClientPoints>(populatedPoints || points),
      transaction: toClient<ClientPointTransaction>(transaction),
    }
  }

  async getUserPoints(userId: string): Promise<ClientPoints> {
    const userIdObj = toObjectIdOrThrow(userId, 'User')
    let points = await Points.findOne({ userId: userIdObj })
      .populate('userId', 'name email avatar')
      .lean()

    if (!points) {
      const newPoints = new Points({ userId: userIdObj })
      await newPoints.save()
      const populated = await Points.findOne({ userId: userIdObj })
        .populate('userId', 'name email avatar')
        .lean()
      return toClient<ClientPoints>(populated || newPoints)
    }

    return toClient<ClientPoints>(points)
  }

  async getTransactions(
    userId: string,
    limit = 50
  ): Promise<ClientPointTransaction[]> {
    const userIdObj = toObjectIdOrThrow(userId, 'User')
    const transactions = await PointTransaction.find({ userId: userIdObj })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean()

    return toClient<ClientPointTransaction[]>(transactions)
  }

  /**
   * Get points breakdown by category
   */
  async getPointsBreakdown(userId: string): Promise<{
    totalPoints: number
    reviewPoints: number
    submissionPoints: number
    weeklyPoints: number
    otherPoints: number
  }> {
    const userIdObj = toObjectIdOrThrow(userId, 'User')
    const points = await Points.findOne({ userId: userIdObj }).lean()
    
    if (!points) {
      return {
        totalPoints: 0,
        reviewPoints: 0,
        submissionPoints: 0,
        weeklyPoints: 0,
        otherPoints: 0,
      }
    }

    // Calculate other points (points not categorized as review or submission)
    const otherPoints = points.totalPoints - points.reviewPoints - points.submissionPoints

    return {
      totalPoints: points.totalPoints,
      reviewPoints: points.reviewPoints,
      submissionPoints: points.submissionPoints,
      weeklyPoints: points.weeklyPoints,
      otherPoints: Math.max(0, otherPoints), // Ensure non-negative
    }
  }

  /**
   * Get user's current rank in a leaderboard category
   */
  async getRank(
    userId: string,
    category: 'top_reviewers' | 'most_improved' | 'most_active' | 'highest_rated'
  ): Promise<{
    rank: number | null
    totalUsers: number
    category: string
  }> {
    const { toObjectIdOrThrow } = await import('../utils/common/ids.js')
    const userIdObj = toObjectIdOrThrow(userId, 'User')

    switch (category) {
      case 'top_reviewers': {
        const userPoints = await Points.findOne({ userId: userIdObj }).lean()
        if (!userPoints) {
          const total = await Points.countDocuments()
          return { rank: null, totalUsers: total, category }
        }

        // Count users with more review points
        const rank = (await Points.countDocuments({
          reviewPoints: { $gt: userPoints.reviewPoints },
        })) + 1

        const total = await Points.countDocuments()
        return { rank, totalUsers: total, category }
      }

      case 'most_improved': {
        // This requires more complex calculation - for now return placeholder
        // In a full implementation, this would calculate based on improvement metrics
        const total = await Points.countDocuments()
        return { rank: null, totalUsers: total, category }
      }

      case 'most_active': {
        // This requires activity calculation - for now return placeholder
        const total = await Points.countDocuments()
        return { rank: null, totalUsers: total, category }
      }

      case 'highest_rated': {
        const { UserProfile } = await import('../db/models/index.js')
        const profile = await UserProfile.findOne({ userId: userIdObj }).lean()
        if (!profile || !profile.stats?.averageReviewRating || profile.stats.averageReviewRating === 0) {
          const total = await UserProfile.countDocuments({
            'stats.averageReviewRating': { $gt: 0 },
          })
          return { rank: null, totalUsers: total, category }
        }

        const rating = profile.stats.averageReviewRating
        const reviewCount = profile.stats.totalReviews || 0
        const score = rating * reviewCount

        // Count users with higher score
        const rank = (await UserProfile.countDocuments({
          $expr: {
            $gt: [
              { $multiply: ['$stats.averageReviewRating', '$stats.totalReviews'] },
              score,
            ],
          },
        })) + 1

        const total = await UserProfile.countDocuments({
          'stats.averageReviewRating': { $gt: 0 },
        })
        return { rank, totalUsers: total, category }
      }

      default:
        const total = await Points.countDocuments()
        return { rank: null, totalUsers: total, category }
    }
  }

  /**
   * Reset weekly points for all users
   * Should be called by a scheduled job (e.g., every Monday)
   */
  async resetWeeklyPoints(): Promise<{ resetCount: number }> {
    const result = await Points.updateMany(
      { weeklyPoints: { $gt: 0 } },
      { $set: { weeklyPoints: 0, lastUpdated: new Date() } }
    )

    return { resetCount: result.modifiedCount }
  }
}

export const scoringService = new ScoringService()

