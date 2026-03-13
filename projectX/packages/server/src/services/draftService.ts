/**
 * Draft Service
 * Handles saving and managing drafts for submissions and reviews
 */

import {
  Draft,
  type IDraft,
  type IDraftContent,
  type DraftType,
} from '../db/models/index.js'
import { submissionService } from './submissionService.js'
import { reviewService } from './reviewService.js'
import { queueService } from './queueService.js'
import { toClient } from '../utils/converters.js'
import { validateObjectId, toObjectIdOrThrow } from '../utils/common/ids.js'
import { NotFoundError, AuthorizationError } from '../utils/common/errors.js'
import type { ClientDraft, ClientSubmission, ClientReview } from '../types/client.js'

export class DraftService {
  /**
   * Save or update a draft
   */
  async saveDraft(
    userId: string,
    type: DraftType,
    content: IDraftContent,
    submissionId?: string // For review drafts
  ): Promise<ClientDraft> {
    validateObjectId(userId, 'User')

    // For review drafts, validate submissionId if provided
    if (type === 'review' && content.submissionId) {
      validateObjectId(content.submissionId, 'Submission')
    }

    // Find existing draft
    // For submissions: one draft per user
    // For reviews: one draft per user per submission
    const query: any = {
      userId: toObjectIdOrThrow(userId, 'User'),
      type,
    }

    if (type === 'review') {
      if (submissionId) {
        query['content.submissionId'] = submissionId
      } else if (content.submissionId) {
        query['content.submissionId'] = content.submissionId
      }
    }

    const existing = await Draft.findOne(query).lean()

    if (existing) {
      // Update existing draft
      const updated = await Draft.findByIdAndUpdate(
        existing._id,
        {
          content,
          lastSavedAt: new Date(),
        },
        { new: true }
      ).lean()

      return toClient<ClientDraft>(updated!)
    } else {
      // Create new draft
      const draft = new Draft({
        userId: toObjectIdOrThrow(userId, 'User'),
        type,
        content,
        lastSavedAt: new Date(),
      })

      await draft.save()
      return toClient<ClientDraft>(draft)
    }
  }

  /**
   * Get a draft
   */
  async getDraft(
    userId: string,
    type: DraftType,
    submissionId?: string
  ): Promise<ClientDraft | null> {
    validateObjectId(userId, 'User')

    const query: any = {
      userId: toObjectIdOrThrow(userId, 'User'),
      type,
    }

    if (type === 'review' && submissionId) {
      validateObjectId(submissionId, 'Submission')
      query['content.submissionId'] = submissionId
    }

    const draft = await Draft.findOne(query).lean()

    return draft ? toClient<ClientDraft>(draft) : null
  }

  /**
   * Delete a draft
   */
  async deleteDraft(userId: string, draftId: string): Promise<void> {
    validateObjectId(userId, 'User')
    validateObjectId(draftId, 'Draft')

    const draft = await Draft.findById(draftId).lean()

    if (!draft) {
      throw new NotFoundError('Draft')
    }

    // Verify ownership
    if (draft.userId.toString() !== userId) {
      throw new AuthorizationError('Not authorized to delete this draft')
    }

    await Draft.findByIdAndDelete(draftId)
  }

  /**
   * List all drafts for a user
   */
  async listDrafts(
    userId: string,
    type?: DraftType
  ): Promise<ClientDraft[]> {
    validateObjectId(userId, 'User')

    const query: any = {
      userId: toObjectIdOrThrow(userId, 'User'),
    }

    if (type) {
      query.type = type
    }

    const drafts = await Draft.find(query)
      .sort({ lastSavedAt: -1 })
      .lean()

    return toClient<ClientDraft[]>(drafts)
  }

  /**
   * Delete expired drafts (30+ days old)
   */
  async deleteExpiredDrafts(): Promise<{ deleted: number }> {
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const result = await Draft.deleteMany({
      lastSavedAt: { $lt: thirtyDaysAgo },
    })

    return { deleted: result.deletedCount || 0 }
  }

  /**
   * Convert draft to submission
   */
  async convertDraftToSubmission(
    draftId: string,
    userId: string
  ): Promise<{ submission: ClientSubmission; draftDeleted: boolean }> {
    validateObjectId(draftId, 'Draft')
    validateObjectId(userId, 'User')

    const draft = await Draft.findById(draftId).lean()

    if (!draft) {
      throw new NotFoundError('Draft')
    }

    if (draft.userId.toString() !== userId) {
      throw new AuthorizationError('Not authorized to use this draft')
    }

    if (draft.type !== 'submission') {
      throw new Error('Draft is not a submission draft')
    }

    const content = draft.content

    // Validate required fields
    if (!content.title || !content.description || !content.code || !content.language) {
      throw new Error('Draft is missing required fields')
    }

    // Create submission
    const submission = await submissionService.create({
      authorId: userId,
      title: content.title,
      description: content.description,
      code: content.code,
      language: content.language,
      githubUrl: content.githubUrl,
    })

    // Delete draft after successful conversion
    await Draft.findByIdAndDelete(draftId)

    return { submission, draftDeleted: true }
  }

  /**
   * Convert draft to review
   */
  async convertDraftToReview(
    draftId: string,
    userId: string
  ): Promise<{ review: ClientReview; draftDeleted: boolean }> {
    validateObjectId(draftId, 'Draft')
    validateObjectId(userId, 'User')

    const draft = await Draft.findById(draftId).lean()

    if (!draft) {
      throw new NotFoundError('Draft')
    }

    if (draft.userId.toString() !== userId) {
      throw new AuthorizationError('Not authorized to use this draft')
    }

    if (draft.type !== 'review') {
      throw new Error('Draft is not a review draft')
    }

    const content = draft.content

    // Validate required fields
    if (!content.submissionId || !content.overallFeedback || !content.rating) {
      throw new Error('Draft is missing required fields')
    }

    if (!content.comments || content.comments.length === 0) {
      throw new Error('Draft must have at least one comment')
    }

    const submissionIdStr =
      typeof content.submissionId === 'string'
        ? content.submissionId
        : (content.submissionId as any)?.toString?.() ?? String(content.submissionId)

    // Create review
    const review = await reviewService.create({
      submissionId: submissionIdStr,
      reviewerId: userId,
      comments: content.comments,
      overallFeedback: content.overallFeedback,
      rating: content.rating,
    })

    // Mark queue item as completed if this submission was claimed from queue
    await queueService.completeClaimedReview(submissionIdStr, userId)

    // Delete draft after successful conversion
    await Draft.findByIdAndDelete(draftId)

    return { review, draftDeleted: true }
  }
}

export const draftService = new DraftService()
