import { z } from 'zod'
import { publicProcedure, protectedProcedure, router } from '../trpc/procedures.js'
import { reviewService, codeAnalysisService, upvoteService, draftService, invitationService, queueService, reviewQualityService } from '../services/index.js'
import { toTRPCError } from '../utils/common/errors.js'
import { codeSchema } from '../utils/common/validation.js'
import { PAGINATION } from '../utils/common/constants.js'
import { IDraftContent, IReviewComment } from '../index.js'

const reviewCommentSchema = z.object({
  lineNumber: z.number().optional(),
  codeSnippet: z.string(),
  comment: z.string(),
  suggestion: z.string().optional(),
})

export const reviewRouter = router({
  getBySubmission: publicProcedure
    .input(z.object({ submissionId: z.string() }))
    .query(async ({ ctx, input }) => {
      return reviewService.getBySubmission(input.submissionId)
    }),

  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      return reviewService.getById(input.id)
    }),

  getUserReviews: protectedProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(10),
      })
    )
    .query(async ({ ctx, input }) => {
      const userId = input.userId || ctx.session?.user?.id
      if (!userId) throw new Error('User ID required')
      return reviewService.getUserReviews(userId, input.page, input.limit)
    }),

  /**
   * Create a review (standalone, not via queue)
   */
  create: protectedProcedure
    .input(
      z.object({
        submissionId: z.string(),
        comments: z.array(reviewCommentSchema).min(1),
        overallFeedback: z.string().min(1),
        rating: z.number().min(1).max(5),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        return await reviewService.create({
          submissionId: input.submissionId,
          reviewerId: userId,
          comments: input.comments as IReviewComment[],
          overallFeedback: input.overallFeedback,
          rating: input.rating,
        })
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Update a review (reviewer only, draft status only)
   */
  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        comments: z.array(reviewCommentSchema).optional(),
        overallFeedback: z.string().min(1).optional(),
        rating: z.number().min(1).max(5).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        const { id, ...updates } = input
        return await reviewService.update(id, userId, updates as Partial<Pick<import('../db/models/Review.js').IReview, 'comments' | 'overallFeedback' | 'rating'>>)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Delete a review (reviewer only, draft status only)
   */
  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        await reviewService.delete(input.id, userId)
        return { success: true, message: 'Review deleted successfully' }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Add a comment to a review (reviewer only)
   */
  addComment: protectedProcedure
    .input(
      z.object({
        reviewId: z.string(),
        lineNumber: z.number().optional(),
        codeSnippet: z.string().min(1),
        comment: z.string().min(1),
        suggestion: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        return await reviewService.addComment(input.reviewId, userId, {
          lineNumber: input.lineNumber,
          codeSnippet: input.codeSnippet,
          comment: input.comment,
          suggestion: input.suggestion,
        })
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Update a comment on a review (reviewer only)
   */
  updateComment: protectedProcedure
    .input(
      z.object({
        reviewId: z.string(),
        commentIndex: z.number().min(0),
        lineNumber: z.number().optional(),
        codeSnippet: z.string().optional(),
        comment: z.string().optional(),
        suggestion: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        const { reviewId, commentIndex, ...updates } = input
        return await reviewService.updateComment(reviewId, userId, commentIndex, updates)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Delete a comment on a review (reviewer only)
   */
  deleteComment: protectedProcedure
    .input(
      z.object({
        reviewId: z.string(),
        commentIndex: z.number().min(0),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        return await reviewService.deleteComment(input.reviewId, userId, input.commentIndex)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Submit a review for a claimed queue item (without using a draft)
   */
  submitReview: protectedProcedure
    .input(
      z.object({
        submissionId: z.string(),
        comments: z.array(reviewCommentSchema).min(1),
        overallFeedback: z.string().min(1),
        rating: z.number().min(1).max(5),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')

        await queueService.ensureClaimedByUser(input.submissionId, userId)

        const review = await reviewService.create({
          submissionId: input.submissionId,
          reviewerId: userId,
          comments: input.comments as IReviewComment[],
          overallFeedback: input.overallFeedback,
          rating: input.rating,
        })

        await queueService.completeClaimedReview(input.submissionId, userId)
        return review
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Accept a review
   */
  acceptReview: protectedProcedure
    .input(
      z.object({
        reviewId: z.string(),
        message: z.string().optional(),
        acceptedChanges: codeSchema.optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        return await reviewService.createResponse(
          input.reviewId,
          userId,
          'accepted',
          {
            message: input.message,
            acceptedChanges: input.acceptedChanges,
          }
        )
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Reject a review
   */
  rejectReview: protectedProcedure
    .input(
      z.object({
        reviewId: z.string(),
        rejectionReason: z.string().min(1),
        message: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        return await reviewService.createResponse(
          input.reviewId,
          userId,
          'rejected',
          {
            message: input.message,
            rejectionReason: input.rejectionReason,
          }
        )
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Request clarification on a review
   */
  requestClarification: protectedProcedure
    .input(
      z.object({
        reviewId: z.string(),
        clarificationRequest: z.string().min(1),
        message: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        return await reviewService.createResponse(
          input.reviewId,
          userId,
          'requested_clarification',
          {
            message: input.message,
            clarificationRequest: input.clarificationRequest,
          }
        )
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get review response by review ID
   */
  getReviewResponse: publicProcedure
    .input(z.object({ reviewId: z.string() }))
    .query(async ({ input }) => {
      try {
        return await reviewService.getResponseByReviewId(input.reviewId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Generate diff for review suggestions
   */
  generateDiff: protectedProcedure
    .input(
      z.object({
        reviewId: z.string(),
        originalCode: codeSchema,
        suggestedCode: codeSchema,
      })
    )
    .mutation(async ({ input }) => {
      try {
        return await codeAnalysisService.generateDiff(
          input.reviewId,
          input.originalCode,
          input.suggestedCode
        )
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get diff by review ID
   */
  getDiff: publicProcedure
    .input(z.object({ reviewId: z.string() }))
    .query(async ({ input }) => {
      try {
        return await codeAnalysisService.getDiffByReviewId(input.reviewId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Accept specific code changes from diff
   */
  acceptChanges: protectedProcedure
    .input(z.object({ reviewId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        // Get the suggested code from diff
        const suggestedCode = await codeAnalysisService.acceptChanges(input.reviewId)

        // Accept the review with the suggested code
        return await reviewService.createResponse(input.reviewId, userId, 'accepted', {
          acceptedChanges: suggestedCode,
        })
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get quality metrics for a review
   */
  getQualityMetrics: publicProcedure
    .input(z.object({ reviewId: z.string() }))
    .query(async ({ input }) => {
      try {
        return await reviewQualityService.getQualityMetrics(input.reviewId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Rate a review's quality (peer rating 1-5)
   */
  rateReviewQuality: protectedProcedure
    .input(
      z.object({
        reviewId: z.string(),
        rating: z.number().min(1).max(5),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) throw new Error('User ID required')
        await reviewQualityService.rateReviewQuality(input.reviewId, userId, input.rating)
        return { success: true }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Upvote a review
   */
  upvote: protectedProcedure
    .input(z.object({ reviewId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        return await upvoteService.upvoteReview(userId, input.reviewId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Remove upvote from review
   */
  removeUpvote: protectedProcedure
    .input(z.object({ reviewId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        await upvoteService.removeUpvoteReview(userId, input.reviewId)
        return { success: true, message: 'Upvote removed successfully' }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get upvotes for a review
   */
  getUpvotes: publicProcedure
    .input(
      z.object({
        reviewId: z.string(),
        page: z.number().min(1).default(PAGINATION.DEFAULT_PAGE),
        limit: z.number().min(1).max(PAGINATION.MAX_LIMIT).default(PAGINATION.DEFAULT_LIMIT),
      })
    )
    .query(async ({ input }) => {
      try {
        return await upvoteService.getReviewUpvotes(input.reviewId, input.page, input.limit)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Check if user has upvoted a review
   */
  hasUpvoted: protectedProcedure
    .input(z.object({ reviewId: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        return await upvoteService.hasUserUpvotedReview(userId, input.reviewId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Save review draft
   */
  saveDraft: protectedProcedure
    .input(
      z.object({
        submissionId: z.string(),
        comments: z
          .array(
            z.object({
              lineNumber: z.number().optional(),
              codeSnippet: z.string(),
              comment: z.string(),
              suggestion: z.string().optional(),
            })
          )
          .optional(),
        overallFeedback: z.string().optional(),
        rating: z.number().min(1).max(5).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        return await draftService.saveDraft(userId, 'review', input as IDraftContent, input.submissionId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get review draft
   */
  getDraft: protectedProcedure
    .input(z.object({ submissionId: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        return await draftService.getDraft(userId, 'review', input.submissionId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Delete review draft
   */
  deleteDraft: protectedProcedure
    .input(z.object({ draftId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        await draftService.deleteDraft(userId, input.draftId)
        return { success: true, message: 'Draft deleted successfully' }
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * List all review drafts
   */
  listDrafts: protectedProcedure.query(async ({ ctx }) => {
    try {
      const userId = ctx.session?.user?.id
      if (!userId) {
        throw new Error('User ID required')
      }

      return await draftService.listDrafts(userId, 'review')
    } catch (error) {
      throw toTRPCError(error as Error)
    }
  }),

  /**
   * Convert draft to review
   */
  convertDraftToReview: protectedProcedure
    .input(z.object({ draftId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        return await draftService.convertDraftToReview(input.draftId, userId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Get invitations received by current user
   */
  getMyInvitations: protectedProcedure
    .input(
      z.object({
        status: z.enum(['pending', 'accepted', 'declined', 'expired']).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        return await invitationService.getInvitationsForUser(userId, input.status)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Accept invitation
   */
  acceptInvitation: protectedProcedure
    .input(z.object({ invitationId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        return await invitationService.acceptInvitation(input.invitationId, userId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Decline invitation
   */
  declineInvitation: protectedProcedure
    .input(z.object({ invitationId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const userId = ctx.session?.user?.id
        if (!userId) {
          throw new Error('User ID required')
        }

        return await invitationService.declineInvitation(input.invitationId, userId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),

  /**
   * Check invitation status
   */
  getInvitationStatus: publicProcedure
    .input(z.object({ invitationId: z.string() }))
    .query(async ({ input }) => {
      try {
        return await invitationService.checkInvitationStatus(input.invitationId)
      } catch (error) {
        throw toTRPCError(error as Error)
      }
    }),
})

