/**
 * WebSocket Event Handlers
 * Handles broadcasting events to connected clients
 */

import { wsManager } from './server.js'
import type { WebSocketMessage } from './server.js'

export class WebSocketHandlers {
  /**
   * Broadcast notification to user
   */
  static broadcastNotification(userId: string, notification: {
    type: string
    title: string
    message: string
    link?: string
  }): void {
    wsManager.sendToUser(userId, {
      type: 'notification',
      payload: notification,
    })
  }

  /**
   * Broadcast review update
   */
  static broadcastReviewUpdate(submissionId: string, review: {
    reviewId: string
    status: string
    reviewerId?: string
  }): void {
    wsManager.broadcast(`reviews:${submissionId}`, {
      type: 'review_update',
      payload: review,
    })
  }

  /**
   * Broadcast points update to user
   */
  static broadcastPointsUpdate(userId: string, points: {
    amount: number
    newTotal: number
    reason: string
  }): void {
    wsManager.sendToUser(userId, {
      type: 'points_update',
      payload: points,
    })
  }

  /**
   * Broadcast achievement unlock to user
   */
  static broadcastAchievementUnlocked(userId: string, achievement: {
    achievementId: string
    name: string
    points: number
  }): void {
    wsManager.sendToUser(userId, {
      type: 'achievement_unlocked',
      payload: achievement,
    })
  }

  /**
   * Broadcast leaderboard update
   */
  static broadcastLeaderboardUpdate(category: string, update: {
    userId: string
    rank: number
    change: number
  }): void {
    wsManager.broadcast(`leaderboard:${category}`, {
      type: 'leaderboard_update',
      payload: update,
    })
  }
}
