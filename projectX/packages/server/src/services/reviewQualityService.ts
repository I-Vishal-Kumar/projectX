/**
 * Review Quality Service
 * Computes quality metrics and stores peer ratings for reviews
 */

import { Types } from 'mongoose'
import { Review, ReviewRating, CodeDiff } from '../db/models/index.js'
import { validateObjectId, toObjectIdOrThrow } from '../utils/common/ids.js'
import { NotFoundError, AuthorizationError } from '../utils/common/errors.js'

export interface ReviewQualityMetrics {
  depthScore: number // Based on comment count and feedback length
  usefulnessScore: number // Based on suggestions and code diff
  peerRatingAverage: number | null
  peerRatingCount: number
  authorRating: number
}

export class ReviewQualityService {
  /**
   * Get quality metrics for a review (depth, usefulness, peer ratings)
   */
  async getQualityMetrics(reviewId: string): Promise<ReviewQualityMetrics> {
    validateObjectId(reviewId, 'Review')

    const review = await Review.findById(reviewId).lean()
    if (!review) throw new NotFoundError('Review')

    const commentCount = review.comments?.length ?? 0
    const feedbackLength = review.overallFeedback?.length ?? 0
    const hasSuggestions = review.comments?.some((c) => c.suggestion && c.suggestion.length > 0) ?? false

    const depthScore = Math.min(
      100,
      Math.round(
        (commentCount * 10 + Math.min(feedbackLength / 10, 50) + (hasSuggestions ? 20 : 0)) / 1.5
      )
    )

    const codeDiff = await CodeDiff.findOne({
      reviewId: toObjectIdOrThrow(reviewId, 'Review'),
    }).lean()
    const usefulnessScore = Math.min(
      100,
      depthScore + (codeDiff ? 15 : 0) + (review.rating >= 4 ? 10 : 0)
    )

    const peerRatings = await ReviewRating.find({
      reviewId: toObjectIdOrThrow(reviewId, 'Review'),
    }).lean()

    const peerRatingCount = peerRatings.length
    const peerRatingAverage =
      peerRatingCount > 0
        ? Math.round(
            (peerRatings.reduce((sum, r) => sum + r.rating, 0) / peerRatingCount) * 100
          ) / 100
        : null

    return {
      depthScore,
      usefulnessScore,
      peerRatingAverage,
      peerRatingCount,
      authorRating: review.rating,
    }
  }

  /**
   * Rate a review's quality (peer rating 1-5). One rating per user per review.
   */
  async rateReviewQuality(reviewId: string, userId: string, rating: number): Promise<void> {
    validateObjectId(reviewId, 'Review')
    validateObjectId(userId, 'User')

    if (rating < 1 || rating > 5) {
      throw new Error('Rating must be between 1 and 5')
    }

    const review = await Review.findById(reviewId).lean()
    if (!review) throw new NotFoundError('Review')

    const reviewerId =
      review.reviewerId instanceof Types.ObjectId
        ? review.reviewerId.toString()
        : String(review.reviewerId)
    if (reviewerId === userId) {
      throw new AuthorizationError('You cannot rate your own review')
    }

    const existing = await ReviewRating.findOne({
      reviewId: toObjectIdOrThrow(reviewId, 'Review'),
      userId: toObjectIdOrThrow(userId, 'User'),
    })

    if (existing) {
      existing.rating = rating
      await existing.save()
      return
    }

    await ReviewRating.create({
      reviewId: toObjectIdOrThrow(reviewId, 'Review'),
      userId: toObjectIdOrThrow(userId, 'User'),
      rating,
    })
  }
}

export const reviewQualityService = new ReviewQualityService()
