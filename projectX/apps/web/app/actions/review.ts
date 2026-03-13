'use server'

import { auth } from '@/lib/auth'
import {
  reviewService,
  scoringService,
  PointTransactionType,
  type ClientReviewComment,
} from '@workspace/server'

interface ReviewComment {
  lineNumber?: number
  codeSnippet: string
  comment: string
  suggestion?: string
}

export async function createReview(data: {
  submissionId: string
  comments: ReviewComment[]
  overallFeedback: string
  rating: number
}) {
  const session = await auth()
  if (!session?.user) {
    throw new Error('Unauthorized')
  }

  // Create review
  if (!session?.user?.id) {
    throw new Error('Unauthorized')
  }

  const review = await reviewService.create({
    ...data,
    reviewerId: session.user.id,
  })

  // Award points for creating review
  await scoringService.awardPoints(
    session.user.id,
    10, // Base points for review
    PointTransactionType.REVIEW,
    review.id,
    'Created a code review'
  )

  return review
}

export async function acceptReview(reviewId: string) {
  const session = await auth()
  if (!session?.user) {
    throw new Error('Unauthorized')
  }

  const review = await reviewService.update(reviewId, {
    status: 'accepted',
  })

  // Award points to reviewer for accepted review
  if (review && review.reviewerId) {
    await scoringService.awardPoints(
      review.reviewerId,
      20, // Bonus points for accepted review
      PointTransactionType.ACCEPTANCE,
      reviewId,
      'Review was accepted by author'
    )
  }

  return review
}

