import { Types } from 'mongoose'
import { Review, ReviewResponse, Submission, IReview } from '../db/models/index.js'
import { ReviewStatus, PointTransactionType } from '../types/enums.js'
import { toClient } from '../utils/converters.js'
import { validateObjectId, toObjectIdOrThrow } from '../utils/common/ids.js'
import { NotFoundError, AuthorizationError, ConflictError } from '../utils/common/errors.js'
import { POINTS } from '../utils/common/constants.js'
import { scoringService } from './scoringService.js'
import type { ClientReview, ClientReviewResponse } from '../types/client.js'
import type { ReviewResponseAction } from '../db/models/index.js'

export class ReviewService {
  async getBySubmission(submissionId: string): Promise<ClientReview[]> {
    const reviews = await Review.find({ submissionId })
      .populate('reviewerId', 'name email avatar')
      .populate('submissionId', 'title')
      .sort({ createdAt: -1 })
      .lean()
    
    return toClient<ClientReview[]>(reviews)
  }

  async getById(id: string): Promise<ClientReview | null> {
    const review = await Review.findById(id)
      .populate('reviewerId', 'name email avatar')
      .populate('submissionId')
      .lean()
    
    return review ? toClient<ClientReview>(review) : null
  }

  async create(data: {
    submissionId: string
    reviewerId: string
    comments: IReview['comments']
    overallFeedback: string
    rating: number
  }): Promise<ClientReview> {
    const review = new Review({
      ...data,
      status: 'submitted',
    })
    const saved = await review.save()

    // Update submission status to 'in_review' now that it has a review
    await Submission.findByIdAndUpdate(data.submissionId, {
      status: 'in_review',
    })

    const populated = await Review.findById(saved._id)
      .populate('reviewerId', 'name email avatar')
      .populate('submissionId', 'title')
      .lean()
    return toClient<ClientReview>(populated!)
  }

  async update(
    id: string,
    reviewerId: string,
    updates: Partial<Pick<IReview, 'comments' | 'overallFeedback' | 'rating'>>
  ): Promise<ClientReview | null> {
    validateObjectId(id, 'Review')
    validateObjectId(reviewerId, 'User')

    const review = await Review.findById(id)
    if (!review) throw new NotFoundError('Review')

    // Verify ownership
    const ownerId = review.reviewerId instanceof Types.ObjectId
      ? review.reviewerId.toString()
      : String(review.reviewerId)
    if (ownerId !== reviewerId) {
      throw new AuthorizationError('Only the reviewer can update this review')
    }

    // Only allow updates on draft reviews
    if (review.status !== ReviewStatus.DRAFT) {
      throw new ConflictError('Only draft reviews can be updated')
    }

    const updated = await Review.findByIdAndUpdate(id, updates, { new: true })
      .populate('reviewerId', 'name email avatar')
      .populate('submissionId', 'title')
      .lean()
    
    return updated ? toClient<ClientReview>(updated) : null
  }

  /**
   * Delete a review (reviewer only, must be draft)
   */
  async delete(id: string, reviewerId: string): Promise<void> {
    validateObjectId(id, 'Review')
    validateObjectId(reviewerId, 'User')

    const review = await Review.findById(id)
    if (!review) throw new NotFoundError('Review')

    // Verify ownership
    const ownerId = review.reviewerId instanceof Types.ObjectId
      ? review.reviewerId.toString()
      : String(review.reviewerId)
    if (ownerId !== reviewerId) {
      throw new AuthorizationError('Only the reviewer can delete this review')
    }

    // Only allow deleting draft reviews
    if (review.status !== ReviewStatus.DRAFT) {
      throw new ConflictError('Only draft reviews can be deleted')
    }

    await Review.findByIdAndDelete(id)
  }

  /**
   * Get reviews by user with pagination
   */
  async getUserReviews(
    userId: string,
    page: number = 1,
    limit: number = 10
  ): Promise<{ reviews: ClientReview[]; total: number }> {
    validateObjectId(userId, 'User')
    const skip = (page - 1) * limit

    const [reviews, total] = await Promise.all([
      Review.find({ reviewerId: toObjectIdOrThrow(userId, 'User') })
        .populate('reviewerId', 'name email avatar')
        .populate('submissionId', 'title')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Review.countDocuments({ reviewerId: toObjectIdOrThrow(userId, 'User') }),
    ])

    return {
      reviews: toClient<ClientReview[]>(reviews),
      total,
    }
  }

  /**
   * Create a review response (accept, reject, or request clarification)
   */
  async createResponse(
    reviewId: string,
    authorId: string,
    action: ReviewResponseAction,
    data: {
      message?: string
      acceptedChanges?: string
      clarificationRequest?: string
      rejectionReason?: string
    }
  ): Promise<ClientReviewResponse> {
    validateObjectId(reviewId, 'Review')
    validateObjectId(authorId, 'User')

    // Check if review exists and get submission info
    const review = await Review.findById(reviewId)
      .populate('submissionId')
      .lean()

    if (!review) {
      throw new NotFoundError('Review')
    }

    const submission = review.submissionId as any
    const submissionAuthorId =
      submission.authorId instanceof Types.ObjectId
        ? submission.authorId.toString()
        : String(submission.authorId)

    // Verify author owns the submission
    if (submissionAuthorId !== authorId) {
      throw new AuthorizationError('You do not have permission to respond to this review')
    }

    // Check if response already exists
    const existingResponse = await ReviewResponse.findOne({ reviewId: toObjectIdOrThrow(reviewId, 'Review') })
    if (existingResponse) {
      throw new ConflictError('A response to this review already exists')
    }

    // Create response
    const response = new ReviewResponse({
      reviewId: toObjectIdOrThrow(reviewId, 'Review'),
      submissionId: toObjectIdOrThrow(submission._id.toString(), 'Submission'),
      authorId: toObjectIdOrThrow(authorId, 'User'),
      action,
      message: data.message,
      acceptedChanges: data.acceptedChanges,
      clarificationRequest: data.clarificationRequest,
      rejectionReason: data.rejectionReason,
    })

    await response.save()

    // Update review status
    if (action === 'accepted') {
      await Review.findByIdAndUpdate(reviewId, { status: ReviewStatus.ACCEPTED })
      
      // Update submission with revised code if provided
      if (data.acceptedChanges) {
        await Submission.findByIdAndUpdate(submission._id, {
          revisedCode: data.acceptedChanges,
          status: 'reviewed',
        })
      } else {
        // Still mark as reviewed even without changes
        await Submission.findByIdAndUpdate(submission._id, {
          status: 'reviewed',
        })
      }

      // Award points to reviewer for accepted review
      const reviewerId = review.reviewerId instanceof Types.ObjectId
        ? review.reviewerId.toString()
        : String(review.reviewerId)
      
      await scoringService.awardPoints(
        reviewerId,
        POINTS.REVIEW_ACCEPTED,
        PointTransactionType.ACCEPTANCE,
        reviewId,
        'Review was accepted by author'
      )
    } else if (action === 'rejected') {
      await Review.findByIdAndUpdate(reviewId, { status: ReviewStatus.REJECTED })
      
      // Award minimal points for participation
      const reviewerId = review.reviewerId instanceof Types.ObjectId
        ? review.reviewerId.toString()
        : String(review.reviewerId)
      
      await scoringService.awardPoints(
        reviewerId,
        POINTS.REVIEW_REJECTED,
        PointTransactionType.REVIEW,
        reviewId,
        'Review was rejected by author'
      )
    }

    const populated = await ReviewResponse.findById(response._id)
      .populate('reviewId', 'overallFeedback rating')
      .populate('submissionId', 'title')
      .populate('authorId', 'name email avatar')
      .lean()

    // Broadcast review update via WebSocket
    try {
      const { WebSocketHandlers } = await import('../websocket/handlers.js')
      const submissionIdStr = submission._id.toString()
      WebSocketHandlers.broadcastReviewUpdate(submissionIdStr, {
        reviewId: reviewId,
        status: action === 'accepted' ? ReviewStatus.ACCEPTED : action === 'rejected' ? ReviewStatus.REJECTED : 'submitted',
        reviewerId: review.reviewerId instanceof Types.ObjectId
          ? review.reviewerId.toString()
          : String(review.reviewerId),
      })
    } catch (error) {
      // WebSocket might not be initialized, ignore
      console.warn('WebSocket broadcast failed:', error)
    }

    return toClient<ClientReviewResponse>(populated!)
  }

  /**
   * Add a comment to a review (reviewer only)
   */
  async addComment(
    reviewId: string,
    userId: string,
    comment: { lineNumber?: number; codeSnippet: string; comment: string; suggestion?: string }
  ): Promise<ClientReview | null> {
    validateObjectId(reviewId, 'Review')
    validateObjectId(userId, 'User')

    const review = await Review.findById(reviewId)
    if (!review) throw new NotFoundError('Review')

    const reviewerId =
      review.reviewerId instanceof Types.ObjectId
        ? review.reviewerId.toString()
        : String(review.reviewerId)
    if (reviewerId !== userId) throw new AuthorizationError('Only the reviewer can add comments')

    review.comments.push(comment as IReview['comments'][0])
    await review.save()

    const populated = await Review.findById(reviewId)
      .populate('reviewerId', 'name email avatar')
      .populate('submissionId', 'title')
      .lean()
    return populated ? toClient<ClientReview>(populated) : null
  }

  /**
   * Update a comment on a review (reviewer only)
   */
  async updateComment(
    reviewId: string,
    userId: string,
    commentIndex: number,
    updates: { lineNumber?: number; codeSnippet?: string; comment?: string; suggestion?: string }
  ): Promise<ClientReview | null> {
    validateObjectId(reviewId, 'Review')
    validateObjectId(userId, 'User')

    const review = await Review.findById(reviewId)
    if (!review) throw new NotFoundError('Review')

    const reviewerId =
      review.reviewerId instanceof Types.ObjectId
        ? review.reviewerId.toString()
        : String(review.reviewerId)
    if (reviewerId !== userId) throw new AuthorizationError('Only the reviewer can update comments')

    if (commentIndex < 0 || commentIndex >= review.comments.length) {
      throw new NotFoundError('Comment')
    }

    const c = review.comments[commentIndex]
    if (!c) throw new NotFoundError('Comment')
    if (updates.lineNumber !== undefined) c.lineNumber = updates.lineNumber
    if (updates.codeSnippet !== undefined) c.codeSnippet = updates.codeSnippet
    if (updates.comment !== undefined) c.comment = updates.comment
    if (updates.suggestion !== undefined) c.suggestion = updates.suggestion
    await review.save()

    const populated = await Review.findById(reviewId)
      .populate('reviewerId', 'name email avatar')
      .populate('submissionId', 'title')
      .lean()
    return populated ? toClient<ClientReview>(populated) : null
  }

  /**
   * Delete a comment on a review (reviewer only)
   */
  async deleteComment(reviewId: string, userId: string, commentIndex: number): Promise<ClientReview | null> {
    validateObjectId(reviewId, 'Review')
    validateObjectId(userId, 'User')

    const review = await Review.findById(reviewId)
    if (!review) throw new NotFoundError('Review')

    const reviewerId =
      review.reviewerId instanceof Types.ObjectId
        ? review.reviewerId.toString()
        : String(review.reviewerId)
    if (reviewerId !== userId) throw new AuthorizationError('Only the reviewer can delete comments')

    if (commentIndex < 0 || commentIndex >= review.comments.length) {
      throw new NotFoundError('Comment')
    }

    review.comments.splice(commentIndex, 1)
    await review.save()

    const populated = await Review.findById(reviewId)
      .populate('reviewerId', 'name email avatar')
      .populate('submissionId', 'title')
      .lean()
    return populated ? toClient<ClientReview>(populated) : null
  }

  /**
   * Get review response by review ID
   */
  async getResponseByReviewId(reviewId: string): Promise<ClientReviewResponse | null> {
    validateObjectId(reviewId, 'Review')
    
    const response = await ReviewResponse.findOne({ reviewId: toObjectIdOrThrow(reviewId, 'Review') })
      .populate('reviewId', 'overallFeedback rating')
      .populate('submissionId', 'title')
      .populate('authorId', 'name email avatar')
      .lean()

    return response ? toClient<ClientReviewResponse>(response) : null
  }
}

export const reviewService = new ReviewService()

