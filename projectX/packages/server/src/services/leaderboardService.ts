/**
 * Leaderboard Service
 * Handles computation and management of weekly leaderboards
 */

import {
  WeeklyLeaderboard,
  Points,
  Review,
  Submission,
  ReviewResponse,
  UserProfile,
  User,
  type LeaderboardCategory,
  type IWeeklyLeaderboardRanking,
} from '../db/models/index.js'
import { ReviewStatus } from '../types/enums.js'
import { getWeekStart, getWeekEnd, getWeekNumber } from '../utils/common/datetime.js'
import { toClient } from '../utils/converters.js'
import { toObjectIdOrThrow } from '../utils/common/ids.js'
import type { ClientUser } from '../types/client.js'

export class LeaderboardService {
  /**
   * Compute weekly leaderboard for a specific category
   */
  async computeWeeklyLeaderboard(
    category: LeaderboardCategory,
    week?: number,
    year?: number
  ): Promise<{
    week: number
    year: number
    category: LeaderboardCategory
    rankings: IWeeklyLeaderboardRanking[]
  }> {
    const now = new Date()
    const targetWeek = week || getWeekNumber(now)
    const targetYear = year || now.getFullYear()
    const weekStart = getWeekStart(now)
    const weekEnd = getWeekEnd(now)

    let rankings: IWeeklyLeaderboardRanking[] = []

    switch (category) {
      case 'top_reviewers':
        rankings = await this.computeTopReviewers(weekStart, weekEnd)
        break
      case 'most_improved':
        rankings = await this.computeMostImproved(weekStart, weekEnd)
        break
      case 'most_active':
        rankings = await this.computeMostActive(weekStart, weekEnd)
        break
      case 'highest_rated':
        rankings = await this.computeHighestRated()
        break
    }

    // Get previous week's rankings to calculate change
    const previousWeek = targetWeek === 1 ? 52 : targetWeek - 1
    const previousYear = targetWeek === 1 ? targetYear - 1 : targetYear
    const previousLeaderboard = await WeeklyLeaderboard.findOne({
      week: previousWeek,
      year: previousYear,
      category,
    }).lean()

    // Calculate rank changes
    if (previousLeaderboard) {
      const previousRankMap = new Map<string, number>()
      previousLeaderboard.rankings.forEach((r) => {
        previousRankMap.set(r.userId.toString(), r.rank)
      })

      rankings = rankings.map((ranking) => {
        const previousRank = previousRankMap.get(ranking.userId.toString())
        const change = previousRank ? previousRank - ranking.rank : 0 // Positive = moved up
        return { ...ranking, change }
      })
    }

    // Save to database
    await WeeklyLeaderboard.findOneAndUpdate(
      { week: targetWeek, year: targetYear, category },
      {
        week: targetWeek,
        year: targetYear,
        category,
        rankings,
        computedAt: new Date(),
        periodStart: weekStart,
        periodEnd: weekEnd,
      },
      { upsert: true, new: true }
    )

    return {
      week: targetWeek,
      year: targetYear,
      category,
      rankings,
    }
  }

  /**
   * Compute top reviewers leaderboard
   */
  private async computeTopReviewers(
    weekStart: Date,
    weekEnd: Date
  ): Promise<IWeeklyLeaderboardRanking[]> {
    const points = await Points.find()
      .populate('userId', 'name email avatar')
      .sort({ reviewPoints: -1 })
      .limit(100)
      .lean()

    return points.map((p, index) => ({
      userId: toObjectIdOrThrow((p.userId as any)._id?.toString() || p.userId.toString(), 'User'),
      rank: index + 1,
      score: p.reviewPoints,
      change: 0, // Will be calculated by caller
      metadata: {
        totalPoints: p.totalPoints,
        weeklyPoints: p.weeklyPoints,
      },
    }))
  }

  /**
   * Compute most improved leaderboard
   */
  private async computeMostImproved(
    weekStart: Date,
    weekEnd: Date
  ): Promise<IWeeklyLeaderboardRanking[]> {
    // Get users with accepted reviews this week
    const acceptedResponses = await ReviewResponse.find({
      action: 'accepted',
      createdAt: { $gte: weekStart, $lte: weekEnd },
    })
      .populate('authorId', 'name email avatar')
      .lean()

    const userScores = new Map<string, { userId: string; score: number; acceptedCount: number }>()

    for (const response of acceptedResponses) {
      const authorId = (response.authorId as any)._id?.toString() || (response.authorId as any).toString()
      if (!userScores.has(authorId)) {
        userScores.set(authorId, {
          userId: authorId,
          score: 0,
          acceptedCount: 0,
        })
      }
      const entry = userScores.get(authorId)!
      entry.acceptedCount++
      entry.score = entry.acceptedCount * 10
    }

    // Add weekly points
    const weeklyPoints = await Points.find({
      weeklyPoints: { $gt: 0 },
      lastUpdated: { $gte: weekStart },
    }).lean()

    for (const point of weeklyPoints) {
      const userId = (point.userId as any)._id?.toString() || point.userId.toString()
      if (!userScores.has(userId)) {
        userScores.set(userId, {
          userId,
          score: 0,
          acceptedCount: 0,
        })
      }
      const entry = userScores.get(userId)!
      entry.score += point.weeklyPoints
    }

    const sorted = Array.from(userScores.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, 100)

    return sorted.map((entry, index) => ({
      userId: toObjectIdOrThrow(entry.userId, 'User'),
      rank: index + 1,
      score: entry.score,
      change: 0,
      metadata: {
        acceptedCount: entry.acceptedCount,
      },
    }))
  }

  /**
   * Compute most active leaderboard
   */
  private async computeMostActive(
    weekStart: Date,
    weekEnd: Date
  ): Promise<IWeeklyLeaderboardRanking[]> {
    const dateFilter = {
      createdAt: {
        $gte: weekStart,
        $lte: weekEnd,
      },
    }

    const [submissions, reviews] = await Promise.all([
      Submission.find(dateFilter).select('authorId').lean(),
      Review.find({
        ...dateFilter,
        status: ReviewStatus.SUBMITTED,
      })
        .select('reviewerId')
        .lean(),
    ])

    const userActivity = new Map<string, { userId: string; score: number; submissions: number; reviews: number }>()

    // Count submissions
    for (const submission of submissions) {
      const authorId = submission.authorId.toString()
      if (!userActivity.has(authorId)) {
        userActivity.set(authorId, {
          userId: authorId,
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
          userId: reviewerId,
          score: 0,
          submissions: 0,
          reviews: 0,
        })
      }
      const entry = userActivity.get(reviewerId)!
      entry.reviews++
      entry.score++
    }

    const sorted = Array.from(userActivity.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, 100)

    return sorted.map((entry, index) => ({
      userId: toObjectIdOrThrow(entry.userId, 'User'),
      rank: index + 1,
      score: entry.score,
      change: 0,
      metadata: {
        submissions: entry.submissions,
        reviews: entry.reviews,
      },
    }))
  }

  /**
   * Compute highest rated leaderboard
   */
  private async computeHighestRated(): Promise<IWeeklyLeaderboardRanking[]> {
    const profiles = await UserProfile.find({
      'stats.totalReviews': { $gt: 0 },
      'stats.averageReviewRating': { $gt: 0 },
    })
      .populate('userId', 'name email avatar')
      .sort({ 'stats.averageReviewRating': -1, 'stats.totalReviews': -1 })
      .limit(100)
      .lean()

    return profiles.map((profile: any, index) => {
      const userId = (profile.userId as any)._id?.toString() || profile.userId.toString()
      return {
        userId: toObjectIdOrThrow(userId, 'User'),
        rank: index + 1,
        score: profile.stats.averageReviewRating * profile.stats.totalReviews,
        change: 0,
        metadata: {
          averageRating: profile.stats.averageReviewRating,
          totalReviews: profile.stats.totalReviews,
        },
      }
    })
  }

  /**
   * Get weekly leaderboard by week and category
   */
  async getWeeklyLeaderboard(
    category: LeaderboardCategory,
    week?: number,
    year?: number
  ) {
    const now = new Date()
    const targetWeek = week || getWeekNumber(now)
    const targetYear = year || now.getFullYear()

    const leaderboard = await WeeklyLeaderboard.findOne({
      week: targetWeek,
      year: targetYear,
      category,
    })
      .populate('rankings.userId', 'name email avatar')
      .lean()

    if (!leaderboard) {
      // Compute if doesn't exist
      return this.computeWeeklyLeaderboard(category, targetWeek, targetYear)
    }

    return {
      week: leaderboard.week,
      year: leaderboard.year,
      category: leaderboard.category,
      rankings: leaderboard.rankings.map((r) => ({
        ...r,
        userId: r.userId,
      })),
      computedAt: leaderboard.computedAt,
      periodStart: leaderboard.periodStart,
      periodEnd: leaderboard.periodEnd,
    }
  }

  /**
   * Get leaderboard history for a category
   */
  async getLeaderboardHistory(
    category: LeaderboardCategory,
    limit: number = 10
  ) {
    const leaderboards = await WeeklyLeaderboard.find({ category })
      .sort({ year: -1, week: -1 })
      .limit(limit)
      .lean()

    return leaderboards.map((lb) => ({
      week: lb.week,
      year: lb.year,
      category: lb.category,
      computedAt: lb.computedAt,
      periodStart: lb.periodStart,
      periodEnd: lb.periodEnd,
      rankingsCount: lb.rankings.length,
    }))
  }

  /**
   * Get current user's position/rank in a category (weekly)
   */
  async getMyPosition(
    userId: string,
    category: LeaderboardCategory,
    week?: number,
    year?: number
  ): Promise<{ rank: number; score: number; totalUsers: number } | null> {
    const now = new Date()
    const targetWeek = week ?? getWeekNumber(now)
    const targetYear = year ?? now.getFullYear()
    const leaderboard = await WeeklyLeaderboard.findOne({
      week: targetWeek,
      year: targetYear,
      category,
    }).lean()

    if (!leaderboard) return null
    const userIdObj = toObjectIdOrThrow(userId, 'User')
    const entry = leaderboard.rankings.find(
      (r) => r.userId.toString() === userIdObj.toString()
    )
    if (!entry) return null
    return {
      rank: entry.rank,
      score: entry.score,
      totalUsers: leaderboard.rankings.length,
    }
  }

  /**
   * Get weekly rankings with pagination
   */
  async getWeeklyRankings(
    category: LeaderboardCategory,
    page: number = 1,
    limit: number = 20,
    week?: number,
    year?: number
  ) {
    const data = await this.getWeeklyLeaderboard(category, week, year)
    const rankings = data.rankings || []
    const total = rankings.length
    const skip = (page - 1) * limit
    const slice = rankings.slice(skip, skip + limit)
    return {
      week: data.week,
      year: data.year,
      category: data.category,
      rankings: slice,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    }
  }

  /**
   * Get all-time leaderboard by category (from Points / UserProfile)
   */
  async getAllTimeLeaderboard(
    category: LeaderboardCategory,
    page: number = 1,
    limit: number = 20
  ) {
    const skip = (page - 1) * limit
    let rankings: IWeeklyLeaderboardRanking[] = []

    switch (category) {
      case 'top_reviewers': {
        const points = await Points.find()
          .populate('userId', 'name email avatar')
          .sort({ reviewPoints: -1 })
          .skip(skip)
          .limit(limit)
          .lean()
        const total = await Points.countDocuments()
        rankings = points.map((p, i) => ({
          userId: toObjectIdOrThrow((p.userId as any)._id?.toString() || (p.userId as any).toString(), 'User'),
          rank: skip + i + 1,
          score: p.reviewPoints,
          change: 0,
          metadata: { totalPoints: p.totalPoints },
        }))
        return {
          category,
          rankings,
          pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
        }
      }
      case 'highest_rated': {
        const profiles = await UserProfile.find({
          'stats.totalReviews': { $gt: 0 },
          'stats.averageReviewRating': { $gt: 0 },
        })
          .populate('userId', 'name email avatar')
          .sort({ 'stats.averageReviewRating': -1, 'stats.totalReviews': -1 })
          .skip(skip)
          .limit(limit)
          .lean()
        const total = await UserProfile.countDocuments({
          'stats.totalReviews': { $gt: 0 },
          'stats.averageReviewRating': { $gt: 0 },
        })
        rankings = (profiles as any[]).map((profile, i) => ({
          userId: toObjectIdOrThrow(
            (profile.userId as any)._id?.toString() || profile.userId.toString(),
            'User'
          ),
          rank: skip + i + 1,
          score: profile.stats.averageReviewRating * profile.stats.totalReviews,
          change: 0,
          metadata: {
            averageRating: profile.stats.averageReviewRating,
            totalReviews: profile.stats.totalReviews,
          },
        }))
        return {
          category,
          rankings,
          pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
        }
      }
      case 'most_active':
      case 'most_improved': {
        // All-time: use Points totalPoints / weeklyPoints as proxy
        const points = await Points.find()
          .populate('userId', 'name email avatar')
          .sort({ totalPoints: -1 })
          .skip(skip)
          .limit(limit)
          .lean()
        const total = await Points.countDocuments()
        rankings = points.map((p, i) => ({
          userId: toObjectIdOrThrow((p.userId as any)._id?.toString() || (p.userId as any).toString(), 'User'),
          rank: skip + i + 1,
          score: (p as any).totalPoints,
          change: 0,
          metadata: {},
        }))
        return {
          category,
          rankings,
          pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
        }
      }
      default: {
        const total = 0
        return { category, rankings: [], pagination: { page, limit, total, totalPages: 0 } }
      }
    }
  }

  /**
   * Get user's rank trend over last N weeks
   */
  async getLeaderboardTrend(
    userId: string,
    category: LeaderboardCategory,
    weeks: number = 8
  ): Promise<{ week: number; year: number; rank: number; score: number }[]> {
    const now = new Date()
    const leaderboards = await WeeklyLeaderboard.find({ category })
      .sort({ year: -1, week: -1 })
      .limit(weeks)
      .lean()

    const userIdStr = toObjectIdOrThrow(userId, 'User').toString()
    const result: { week: number; year: number; rank: number; score: number }[] = []

    for (const lb of leaderboards) {
      const entry = lb.rankings.find((r) => r.userId.toString() === userIdStr)
      if (entry) {
        result.push({
          week: lb.week,
          year: lb.year,
          rank: entry.rank,
          score: entry.score,
        })
      }
    }

    return result.reverse()
  }
}

export const leaderboardService = new LeaderboardService()
