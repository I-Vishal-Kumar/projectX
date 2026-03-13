/**
 * Upvote Service
 * Handles upvoting for submissions and reviews
 */

import {
  SubmissionUpvote,
  ReviewUpvote,
  Submission,
  Review,
  UserProfile,
  type ISubmissionUpvote,
  type IReviewUpvote,
} from '../db/models/index.js'
import { scoringService } from './scoringService.js'
import { PointTransactionType } from '../types/enums.js'
import { toClient } from '../utils/converters.js'
import { validateObjectId, toObjectIdOrThrow } from '../utils/common/ids.js'
import { NotFoundError, ConflictError } from '../utils/common/errors.js'
import { PAGINATION } from '../utils/common/constants.js'
import type {
  ClientSubmissionUpvote,
  ClientReviewUpvote,
  PaginatedResponse,
} from '../types/client.js'

export class UpvoteService {
  /**
   * Upvote a submission
   */
  async upvoteSubmission(userId: string, submissionId: string): Promise<ClientSubmissionUpvote> {
    validateObjectId(userId, 'User')
    validateObjectId(submissionId, 'Submission')

    // Check if submission exists
    const submission = await Submission.findById(submissionId).lean()
    if (!submission) {
      throw new NotFoundError('Submission')
    }

    // Check if already upvoted
    const existing = await SubmissionUpvote.findOne({
      submissionId: toObjectIdOrThrow(submissionId, 'Submission'),
      userId: toObjectIdOrThrow(userId, 'User'),
    }).lean()

    if (existing) {
      throw new ConflictError('Submission already upvoted')
    }

    // Prevent self-upvote
    if (submission.authorId.toString() === userId) {
      throw new ConflictError('Cannot upvote your own submission')
    }

    // Create upvote
    const upvote = new SubmissionUpvote({
      submissionId: toObjectIdOrThrow(submissionId, 'Submission'),
      userId: toObjectIdOrThrow(userId, 'User'),
    })
    await upvote.save()

    // Award points to submission author
    const authorId = submission.authorId.toString()
    await scoringService.awardPoints(
      authorId,
      2,
      PointTransactionType.UPVOTE,
      submissionId,
      'Upvote received on submission'
    )

    // Update user profile stats
    await UserProfile.findOneAndUpdate(
      { userId: toObjectIdOrThrow(authorId, 'User') },
      { $inc: { 'stats.upvotesReceived': 1 } },
      { upsert: false }
    )

    return toClient<ClientSubmissionUpvote>(upvote)
  }

  /**
   * Remove upvote from submission
   */
  async removeUpvoteSubmission(userId: string, submissionId: string): Promise<void> {
    validateObjectId(userId, 'User')
    validateObjectId(submissionId, 'Submission')

    const upvote = await SubmissionUpvote.findOneAndDelete({
      submissionId: toObjectIdOrThrow(submissionId, 'Submission'),
      userId: toObjectIdOrThrow(userId, 'User'),
    }).lean()

    if (!upvote) {
      throw new NotFoundError('Upvote')
    }

    // Get submission to find author
    const submission = await Submission.findById(submissionId).lean()
    if (submission) {
      const authorId = submission.authorId.toString()

      // Deduct points (only if within 24 hours to prevent abuse)
      const upvoteAge = Date.now() - new Date(upvote.createdAt).getTime()
      const hoursSinceUpvote = upvoteAge / (1000 * 60 * 60)

      if (hoursSinceUpvote <= 24) {
        // Award negative points (deduct)
        await scoringService.awardPoints(
          authorId,
          -2,
          PointTransactionType.UPVOTE,
          submissionId,
          'Upvote removed from submission'
        )

        // Update user profile stats
        await UserProfile.findOneAndUpdate(
          { userId: toObjectIdOrThrow(authorId, 'User') },
          { $inc: { 'stats.upvotesReceived': -1 } },
          { upsert: false }
        )
      }
    }
  }

  /**
   * Upvote a review
   */
  async upvoteReview(userId: string, reviewId: string): Promise<ClientReviewUpvote> {
    validateObjectId(userId, 'User')
    validateObjectId(reviewId, 'Review')

    // Check if review exists
    const review = await Review.findById(reviewId).lean()
    if (!review) {
      throw new NotFoundError('Review')
    }

    // Check if already upvoted
    const existing = await ReviewUpvote.findOne({
      reviewId: toObjectIdOrThrow(reviewId, 'Review'),
      userId: toObjectIdOrThrow(userId, 'User'),
    }).lean()

    if (existing) {
      throw new ConflictError('Review already upvoted')
    }

    // Prevent self-upvote
    if (review.reviewerId.toString() === userId) {
      throw new ConflictError('Cannot upvote your own review')
    }

    // Create upvote
    const upvote = new ReviewUpvote({
      reviewId: toObjectIdOrThrow(reviewId, 'Review'),
      userId: toObjectIdOrThrow(userId, 'User'),
    })
    await upvote.save()

    // Award points to review author
    const reviewerId = review.reviewerId.toString()
    await scoringService.awardPoints(
      reviewerId,
      2,
      PointTransactionType.UPVOTE,
      reviewId,
      'Upvote received on review'
    )

    // Update user profile stats
    await UserProfile.findOneAndUpdate(
      { userId: toObjectIdOrThrow(reviewerId, 'User') },
      { $inc: { 'stats.upvotesReceived': 1 } },
      { upsert: false }
    )

    return toClient<ClientReviewUpvote>(upvote)
  }

  /**
   * Remove upvote from review
   */
  async removeUpvoteReview(userId: string, reviewId: string): Promise<void> {
    validateObjectId(userId, 'User')
    validateObjectId(reviewId, 'Review')

    const upvote = await ReviewUpvote.findOneAndDelete({
      reviewId: toObjectIdOrThrow(reviewId, 'Review'),
      userId: toObjectIdOrThrow(userId, 'User'),
    }).lean()

    if (!upvote) {
      throw new NotFoundError('Upvote')
    }

    // Get review to find reviewer
    const review = await Review.findById(reviewId).lean()
    if (review) {
      const reviewerId = review.reviewerId.toString()

      // Deduct points (only if within 24 hours)
      const upvoteAge = Date.now() - new Date(upvote.createdAt).getTime()
      const hoursSinceUpvote = upvoteAge / (1000 * 60 * 60)

      if (hoursSinceUpvote <= 24) {
        // Award negative points (deduct)
        await scoringService.awardPoints(
          reviewerId,
          -2,
          PointTransactionType.UPVOTE,
          reviewId,
          'Upvote removed from review'
        )

        // Update user profile stats
        await UserProfile.findOneAndUpdate(
          { userId: toObjectIdOrThrow(reviewerId, 'User') },
          { $inc: { 'stats.upvotesReceived': -1 } },
          { upsert: false }
        )
      }
    }
  }

  /**
   * Get upvotes for a submission
   */
  async getSubmissionUpvotes(
    submissionId: string,
    page: number = PAGINATION.DEFAULT_PAGE,
    limit: number = PAGINATION.DEFAULT_LIMIT
  ): Promise<{ count: number; upvotes: ClientSubmissionUpvote[]; pagination: any }> {
    validateObjectId(submissionId, 'Submission')

    const skip = (page - 1) * limit

    const [upvotes, count] = await Promise.all([
      SubmissionUpvote.find({
        submissionId: toObjectIdOrThrow(submissionId, 'Submission'),
      })
        .populate('userId', 'name email avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      SubmissionUpvote.countDocuments({
        submissionId: toObjectIdOrThrow(submissionId, 'Submission'),
      }),
    ])

    return {
      count,
      upvotes: toClient<ClientSubmissionUpvote[]>(upvotes),
      pagination: {
        page,
        limit,
        total: count,
        totalPages: Math.ceil(count / limit),
      },
    }
  }

  /**
   * Get upvotes for a review
   */
  async getReviewUpvotes(
    reviewId: string,
    page: number = PAGINATION.DEFAULT_PAGE,
    limit: number = PAGINATION.DEFAULT_LIMIT
  ): Promise<{ count: number; upvotes: ClientReviewUpvote[]; pagination: any }> {
    validateObjectId(reviewId, 'Review')

    const skip = (page - 1) * limit

    const [upvotes, count] = await Promise.all([
      ReviewUpvote.find({
        reviewId: toObjectIdOrThrow(reviewId, 'Review'),
      })
        .populate('userId', 'name email avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ReviewUpvote.countDocuments({
        reviewId: toObjectIdOrThrow(reviewId, 'Review'),
      }),
    ])

    return {
      count,
      upvotes: toClient<ClientReviewUpvote[]>(upvotes),
      pagination: {
        page,
        limit,
        total: count,
        totalPages: Math.ceil(count / limit),
      },
    }
  }

  /**
   * Check if user has upvoted a submission
   */
  async hasUserUpvotedSubmission(userId: string, submissionId: string): Promise<boolean> {
    validateObjectId(userId, 'User')
    validateObjectId(submissionId, 'Submission')

    const upvote = await SubmissionUpvote.findOne({
      submissionId: toObjectIdOrThrow(submissionId, 'Submission'),
      userId: toObjectIdOrThrow(userId, 'User'),
    }).lean()

    return !!upvote
  }

  /**
   * Check if user has upvoted a review
   */
  async hasUserUpvotedReview(userId: string, reviewId: string): Promise<boolean> {
    validateObjectId(userId, 'User')
    validateObjectId(reviewId, 'Review')

    const upvote = await ReviewUpvote.findOne({
      reviewId: toObjectIdOrThrow(reviewId, 'Review'),
      userId: toObjectIdOrThrow(userId, 'User'),
    }).lean()

    return !!upvote
  }

  /**
   * Get all upvotes by a user
   */
  async getUserUpvotes(
    userId: string,
    type?: 'submission' | 'review',
    page: number = PAGINATION.DEFAULT_PAGE,
    limit: number = PAGINATION.DEFAULT_LIMIT
  ): Promise<{
    submissionUpvotes: ClientSubmissionUpvote[]
    reviewUpvotes: ClientReviewUpvote[]
    pagination: any
  }> {
    validateObjectId(userId, 'User')

    const skip = (page - 1) * limit

    const queries: Promise<any>[] = []

    if (!type || type === 'submission') {
      queries.push(
        SubmissionUpvote.find({ userId: toObjectIdOrThrow(userId, 'User') })
          .populate('submissionId', 'title')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean()
      )
    } else {
      queries.push(Promise.resolve([]))
    }

    if (!type || type === 'review') {
      queries.push(
        ReviewUpvote.find({ userId: toObjectIdOrThrow(userId, 'User') })
          .populate('reviewId', 'overallFeedback rating')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean()
      )
    } else {
      queries.push(Promise.resolve([]))
    }

    const [submissionUpvotes, reviewUpvotes] = await Promise.all(queries)

    const totalCount = (submissionUpvotes.length || 0) + (reviewUpvotes.length || 0)

    return {
      submissionUpvotes: toClient<ClientSubmissionUpvote[]>(submissionUpvotes),
      reviewUpvotes: toClient<ClientReviewUpvote[]>(reviewUpvotes),
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    }
  }
}

export const upvoteService = new UpvoteService()
