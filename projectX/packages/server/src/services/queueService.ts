/**
 * Queue Service
 * Handles review queue management, matching, and priority calculation
 */

import { Types } from 'mongoose'
import { ReviewQueue, Submission, UserProfile } from '../db/models/index.js'
import { NotFoundError, ConflictError, AuthorizationError } from '../utils/common/errors.js'
import { validateObjectId, toObjectIdOrThrow } from '../utils/common/ids.js'
import { getReviewQueueExpiration, isExpired } from '../utils/common/datetime.js'
import { POINTS } from '../utils/common/constants.js'
import { toClient } from '../utils/converters.js'
import type { ISubmission } from '../db/models/index.js'
import type { ClientReviewQueue, PaginatedResponse } from '../types/client.js'

export interface QueueOptions {
  priority?: 'low' | 'medium' | 'high'
  estimatedTimeMinutes?: number
  pointsReward?: number
  requiredSkills?: string[]
  difficulty?: 'beginner' | 'intermediate' | 'advanced'
  expiresAt?: Date
}

export interface ReviewFilters {
  difficulty?: 'beginner' | 'intermediate' | 'advanced'
  minPointsReward?: number
  maxEstimatedTime?: number
  requiredSkills?: string[]
  priority?: 'low' | 'medium' | 'high'
}

export class QueueService {
  /**
   * Add submission to review queue
   */
  async addToQueue(
    submissionId: string,
    options: QueueOptions = {}
  ): Promise<ClientReviewQueue> {
    validateObjectId(submissionId, 'Submission')

    // Check if submission exists
    const submission = await Submission.findById(submissionId).lean()
    if (!submission) {
      throw new NotFoundError('Submission')
    }

    // Check if already in queue
    const existingQueue = await ReviewQueue.findOne({
      submissionId: toObjectIdOrThrow(submissionId, 'Submission'),
      status: { $in: ['open', 'claimed', 'in_progress'] },
    })

    if (existingQueue) {
      throw new ConflictError('Submission is already in the review queue')
    }

    // Calculate defaults if not provided
    const priority = options.priority || this.calculatePriority(submission)
    const estimatedTimeMinutes =
      options.estimatedTimeMinutes || this.estimateTime(submission.code.length, submission.language)
    const pointsReward =
      options.pointsReward || this.calculatePointsReward(submission, priority)
    const requiredSkills = options.requiredSkills || [submission.language]
    const difficulty = options.difficulty || this.inferDifficulty(submission)
    const expiresAt = options.expiresAt || getReviewQueueExpiration()

    const queueItem = new ReviewQueue({
      submissionId: toObjectIdOrThrow(submissionId, 'Submission'),
      priority,
      estimatedTimeMinutes,
      pointsReward,
      requiredSkills,
      difficulty,
      expiresAt,
      status: 'open',
    })

    const saved = await queueItem.save()
    const populated = await ReviewQueue.findById(saved._id)
      .populate('submissionId', 'title language description')
      .lean()

    return toClient<ClientReviewQueue>(populated!)
  }

  /**
   * Remove submission from queue
   */
  async removeFromQueue(submissionId: string, userId: string): Promise<void> {
    validateObjectId(submissionId, 'Submission')
    validateObjectId(userId, 'User')

    // Check if submission exists and user owns it
    const submission = await Submission.findById(submissionId).lean()
    if (!submission) {
      throw new NotFoundError('Submission')
    }

    const submissionAuthorId =
      submission.authorId instanceof Types.ObjectId
        ? submission.authorId.toString()
        : String(submission.authorId)

    if (submissionAuthorId !== userId) {
      throw new AuthorizationError('You do not have permission to remove this submission from queue')
    }

    // Find queue item
    const queueItem = await ReviewQueue.findOne({
      submissionId: toObjectIdOrThrow(submissionId, 'Submission'),
      status: { $in: ['open', 'claimed'] },
    })

    if (!queueItem) {
      throw new NotFoundError('Queue item')
    }

    // Only allow removal if not in progress
    if (queueItem.status === 'claimed' && queueItem.claimedBy) {
      const claimedById =
        queueItem.claimedBy instanceof Types.ObjectId
          ? queueItem.claimedBy.toString()
          : String(queueItem.claimedBy)

      // Author can remove even if claimed, but set status to expired
      queueItem.status = 'expired'
      await queueItem.save()
    } else {
      // Just delete if open
      await ReviewQueue.findByIdAndDelete(queueItem._id)
    }
  }

  /**
   * Claim a review from the queue
   */
  async claimReview(queueId: string, userId: string): Promise<ClientReviewQueue> {
    validateObjectId(queueId, 'Queue item')
    validateObjectId(userId, 'User')

    const queueItem = await ReviewQueue.findById(queueId).lean()
    if (!queueItem) {
      throw new NotFoundError('Queue item')
    }

    if (queueItem.status !== 'open') {
      throw new ConflictError('This queue item is not available for claiming')
    }

    if (isExpired(queueItem.expiresAt)) {
      // Auto-expire
      await ReviewQueue.findByIdAndUpdate(queueId, { status: 'expired' })
      throw new ConflictError('This queue item has expired')
    }

    // Update queue item
    const updated = await ReviewQueue.findByIdAndUpdate(
      queueId,
      {
        status: 'claimed',
        claimedBy: toObjectIdOrThrow(userId, 'User'),
        claimedAt: new Date(),
      },
      { new: true }
    )
      .populate('submissionId', 'title language description')
      .populate('claimedBy', 'name email avatar')
      .lean()

    if (!updated) {
      throw new NotFoundError('Queue item')
    }

    return toClient<ClientReviewQueue>(updated)
  }

  /**
   * Release a claimed review back to the queue
   */
  async releaseReview(queueId: string, userId: string): Promise<ClientReviewQueue> {
    validateObjectId(queueId, 'Queue item')
    validateObjectId(userId, 'User')

    const queueItem = await ReviewQueue.findById(queueId).lean()
    if (!queueItem) {
      throw new NotFoundError('Queue item')
    }

    if (!queueItem.claimedBy) {
      throw new ConflictError('This queue item is not claimed')
    }

    const claimedById =
      queueItem.claimedBy instanceof Types.ObjectId
        ? queueItem.claimedBy.toString()
        : String(queueItem.claimedBy)

    if (claimedById !== userId) {
      throw new AuthorizationError('You do not have permission to release this queue item')
    }

    if (queueItem.status !== 'claimed' && queueItem.status !== 'in_progress') {
      throw new ConflictError('This queue item cannot be released')
    }

    // Release back to open
    const updated = await ReviewQueue.findByIdAndUpdate(
      queueId,
      {
        status: 'open',
        $unset: { claimedBy: 1, claimedAt: 1 },
      },
      { new: true }
    )
      .populate('submissionId', 'title language description')
      .lean()

    if (!updated) {
      throw new NotFoundError('Queue item')
    }

    return toClient<ClientReviewQueue>(updated)
  }

  /**
   * Find matching reviews for a user based on their skills
   */
  async findMatchingReviews(
    userId: string,
    filters: ReviewFilters = {},
    page: number = 1,
    limit: number = 20
  ): Promise<PaginatedResponse<ClientReviewQueue>> {
    validateObjectId(userId, 'User')

    // Get user profile to match skills
    const profile = await UserProfile.findOne({ userId: toObjectIdOrThrow(userId, 'User') }).lean()
    const userSkills = profile?.skills || []
    const userExpertise = profile?.expertise || []
    const allUserSkills = [...userSkills, ...userExpertise].map((s) => s.toLowerCase())

    // Build query
    const query: any = {
      status: 'open',
      expiresAt: { $gt: new Date() }, // Not expired
    }

    if (filters.difficulty) {
      query.difficulty = filters.difficulty
    }

    if (filters.minPointsReward) {
      query.pointsReward = { $gte: filters.minPointsReward }
    }

    if (filters.maxEstimatedTime) {
      query.estimatedTimeMinutes = { $lte: filters.maxEstimatedTime }
    }

    if (filters.priority) {
      query.priority = filters.priority
    }

    // Match skills if user has skills
    if (allUserSkills.length > 0 || filters.requiredSkills) {
      const skillsToMatch = filters.requiredSkills || allUserSkills
      query.requiredSkills = {
        $in: skillsToMatch.map((s) => new RegExp(s, 'i')),
      }
    }

    const skip = (page - 1) * limit

    const [items, total] = await Promise.all([
      ReviewQueue.find(query)
        .populate('submissionId', 'title language description')
        .sort({ priority: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ReviewQueue.countDocuments(query),
    ])

    // Convert to client types
    const clientItems = items.map((item) => toClient<ClientReviewQueue>(item))

    // Sort by match score (skills match first, then priority)
    clientItems.sort((a, b) => {
      // Priority first
      const priorityOrder = { high: 3, medium: 2, low: 1 }
      const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority]
      if (priorityDiff !== 0) return priorityDiff

      // Then points reward
      return b.pointsReward - a.pointsReward
    })

    return {
      data: clientItems,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    }
  }

  /**
   * Get available reviews (marketplace listing)
   */
  async listAvailable(
    filters: ReviewFilters = {},
    page: number = 1,
    limit: number = 20
  ): Promise<PaginatedResponse<ClientReviewQueue>> {
    const query: any = {
      status: 'open',
      expiresAt: { $gt: new Date() },
    }

    if (filters.difficulty) {
      query.difficulty = filters.difficulty
    }

    if (filters.minPointsReward) {
      query.pointsReward = { $gte: filters.minPointsReward }
    }

    if (filters.maxEstimatedTime) {
      query.estimatedTimeMinutes = { $lte: filters.maxEstimatedTime }
    }

    if (filters.priority) {
      query.priority = filters.priority
    }

    if (filters.requiredSkills && filters.requiredSkills.length > 0) {
      query.requiredSkills = {
        $in: filters.requiredSkills.map((s) => new RegExp(s, 'i')),
      }
    }

    const skip = (page - 1) * limit

    const [items, total] = await Promise.all([
      ReviewQueue.find(query)
        .populate('submissionId', 'title language description')
        .sort({ priority: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ReviewQueue.countDocuments(query),
    ])

    return {
      data: items.map((item) => toClient<ClientReviewQueue>(item)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    }
  }

  /**
   * Get queue statistics (counts by status, optional average wait time)
   */
  async getQueueStats(): Promise<{
    open: number
    claimed: number
    inProgress: number
    completed: number
    expired: number
    averageWaitTimeMinutes?: number
  }> {
    const [open, claimed, inProgress, completed, expired, completedAgg] = await Promise.all([
      ReviewQueue.countDocuments({ status: 'open', expiresAt: { $gt: new Date() } }),
      ReviewQueue.countDocuments({ status: 'claimed' }),
      ReviewQueue.countDocuments({ status: 'in_progress' }),
      ReviewQueue.countDocuments({ status: 'completed' }),
      ReviewQueue.countDocuments({ status: 'expired' }),
      ReviewQueue.aggregate<{ avgMinutes: number }>([
        { $match: { status: 'completed', claimedAt: { $exists: true, $ne: null } } },
        { $addFields: { durationMinutes: { $divide: [{ $subtract: [new Date(), '$claimedAt'] }, 60000] } } },
        { $group: { _id: null, avgMinutes: { $avg: '$durationMinutes' } } },
      ]),
    ])

    const averageWaitTimeMinutes =
      completedAgg[0]?.avgMinutes != null
        ? Math.round(completedAgg[0].avgMinutes * 10) / 10
        : undefined

    return {
      open,
      claimed,
      inProgress,
      completed,
      expired,
      averageWaitTimeMinutes,
    }
  }

  /**
   * Estimated wait time for a submission in queue (by recent completion times for same priority)
   */
  async getWaitTime(options?: {
    priority?: 'low' | 'medium' | 'high'
    difficulty?: 'beginner' | 'intermediate' | 'advanced'
  }): Promise<{ estimatedWaitMinutes: number }> {
    const match: any = { status: 'completed', claimedAt: { $exists: true, $ne: null } }
    if (options?.priority) match.priority = options.priority
    if (options?.difficulty) match.difficulty = options.difficulty

    const [agg] = await ReviewQueue.aggregate<{ avgMinutes: number }>([
      { $match: match },
      { $addFields: { durationMinutes: { $divide: [{ $subtract: [new Date(), '$claimedAt'] }, 60000] } } },
      { $group: { _id: null, avgMinutes: { $avg: '$durationMinutes' } } },
    ])

    const estimatedWaitMinutes =
      agg?.avgMinutes != null ? Math.max(5, Math.round(agg.avgMinutes)) : 30
    return { estimatedWaitMinutes }
  }

  /**
   * Get queue position for a submission (author's submission in queue)
   */
  async getQueuePosition(submissionId: string, userId: string): Promise<{
    position: number
    queueId: string
    status: string
    estimatedWaitMinutes?: number
  } | null> {
    validateObjectId(submissionId, 'Submission')
    validateObjectId(userId, 'User')

    const submission = await Submission.findById(submissionId).lean()
    if (!submission) return null
    const authorId =
      submission.authorId instanceof Types.ObjectId
        ? submission.authorId.toString()
        : String(submission.authorId)
    if (authorId !== userId) return null

    const queueItem = await ReviewQueue.findOne({
      submissionId: toObjectIdOrThrow(submissionId, 'Submission'),
      status: { $in: ['open', 'claimed', 'in_progress'] },
    }).lean()

    if (!queueItem) return null

    // Position = 1-based rank among open items (items ahead = older createdAt)
    const aheadCount =
      queueItem.status === 'open'
        ? await ReviewQueue.countDocuments({
            status: 'open',
            expiresAt: { $gt: new Date() },
            createdAt: { $lt: queueItem.createdAt },
          })
        : 0
    const position = queueItem.status === 'open' ? aheadCount + 1 : 0

    const { estimatedWaitMinutes } = await this.getWaitTime({ priority: queueItem.priority })

    return {
      position,
      queueId: queueItem._id.toString(),
      status: queueItem.status,
      estimatedWaitMinutes,
    }
  }

  /**
   * Get my claimed reviews
   */
  async getMyClaimed(
    userId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<PaginatedResponse<ClientReviewQueue>> {
    validateObjectId(userId, 'User')

    const query = {
      claimedBy: toObjectIdOrThrow(userId, 'User'),
      status: { $in: ['claimed', 'in_progress'] },
    }

    const skip = (page - 1) * limit

    const [items, total] = await Promise.all([
      ReviewQueue.find(query)
        .populate('submissionId', 'title language description')
        .sort({ claimedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ReviewQueue.countDocuments(query),
    ])

    return {
      data: items.map((item) => toClient<ClientReviewQueue>(item)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    }
  }

  /**
   * Calculate priority based on submission characteristics
   */
  calculatePriority(submission: ISubmission | { code: string; language: string }): 'low' | 'medium' | 'high' {
    // Simple priority calculation based on code length
    const codeLength = submission.code.length
    if (codeLength > 5000) return 'high'
    if (codeLength > 1000) return 'medium'
    return 'low'
  }

  /**
   * Estimate time in minutes to review code
   */
  estimateTime(codeLength: number, language: string): number {
    // Base estimate: ~100 lines per minute
    const lines = codeLength / 50 // Approximate lines (assuming ~50 chars per line)
    const baseMinutes = Math.ceil(lines / 100)

    // Language complexity multipliers
    const complexityMultipliers: Record<string, number> = {
      javascript: 1.0,
      typescript: 1.2,
      python: 0.9,
      java: 1.3,
      cpp: 1.4,
      c: 1.3,
      go: 1.1,
      rust: 1.5,
      ruby: 0.95,
      php: 1.0,
    }

    const multiplier = complexityMultipliers[language.toLowerCase()] || 1.0
    const estimated = Math.ceil(baseMinutes * multiplier)

    // Minimum 5 minutes, maximum 120 minutes
    return Math.max(5, Math.min(120, estimated))
  }

  /**
   * Calculate points reward based on submission and priority
   */
  calculatePointsReward(
    submission: ISubmission | { code: string; language: string },
    priority: 'low' | 'medium' | 'high'
  ): number {
    const baseReward = POINTS.REVIEW_COMPLETED.BASE

    // Priority multipliers
    const priorityMultipliers = {
      low: 1.0,
      medium: 1.2,
      high: 1.5,
    }

    const multiplier = priorityMultipliers[priority]
    const reward = Math.floor(baseReward * multiplier)

    // Clamp between min and max
    return Math.max(POINTS.REVIEW_COMPLETED.MIN, Math.min(POINTS.REVIEW_COMPLETED.MAX, reward))
  }

  /**
   * Infer difficulty from submission
   */
  private inferDifficulty(submission: ISubmission | { code: string; language: string }): 'beginner' | 'intermediate' | 'advanced' {
    const codeLength = submission.code.length
    // Simple heuristic - can be enhanced
    if (codeLength < 200) return 'beginner'
    if (codeLength < 1000) return 'intermediate'
    return 'advanced'
  }

  /**
   * Ensure the submission is claimed by the user (for submitReview). Throws if not.
   */
  async ensureClaimedByUser(submissionId: string, userId: string): Promise<void> {
    validateObjectId(submissionId, 'Submission')
    validateObjectId(userId, 'User')

    const item = await ReviewQueue.findOne({
      submissionId: toObjectIdOrThrow(submissionId, 'Submission'),
      claimedBy: toObjectIdOrThrow(userId, 'User'),
      status: { $in: ['claimed', 'in_progress'] },
    }).lean()

    if (!item) {
      throw new AuthorizationError(
        'You must claim this submission from the queue before submitting a review, or submit via an invitation.'
      )
    }
  }

  /**
   * Mark a claimed queue item as completed when the reviewer submits their review
   */
  async completeClaimedReview(submissionId: string, reviewerId: string): Promise<void> {
    validateObjectId(submissionId, 'Submission')
    validateObjectId(reviewerId, 'User')

    const result = await ReviewQueue.updateOne(
      {
        submissionId: toObjectIdOrThrow(submissionId, 'Submission'),
        claimedBy: toObjectIdOrThrow(reviewerId, 'User'),
        status: { $in: ['claimed', 'in_progress'] },
      },
      { status: 'completed' }
    )

    if (result.matchedCount === 0) {
      // Not in queue or not claimed by this user - no error, just no-op (e.g. invited review)
      return
    }
  }

  /**
   * Expire old queue items (should be called by a background job)
   */
  async expireOldQueueItems(): Promise<number> {
    const result = await ReviewQueue.updateMany(
      {
        expiresAt: { $lt: new Date() },
        status: { $in: ['open', 'claimed'] },
      },
      {
        status: 'expired',
      }
    )

    return result.modifiedCount
  }
}

export const queueService = new QueueService()
