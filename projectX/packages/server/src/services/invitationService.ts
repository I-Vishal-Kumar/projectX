/**
 * Invitation Service
 * Handles review invitations workflow
 */

import { Types } from 'mongoose'
import {
  ReviewInvitation,
  Submission,
  User,
  Notification,
  type IReviewInvitation,
  type ReviewInvitationStatus,
} from '../db/models/index.js'
import { queueService } from './queueService.js'
import { NotificationType } from '../types/enums.js'
import { toClient } from '../utils/converters.js'
import { validateObjectId, toObjectIdOrThrow } from '../utils/common/ids.js'
import { NotFoundError, ConflictError, AuthorizationError } from '../utils/common/errors.js'
import type { ClientReviewInvitation } from '../types/client.js'

export class InvitationService {
  /**
   * Send invitation to a reviewer
   */
  async sendInvitation(
    submissionId: string,
    inviterId: string,
    inviteeId: string,
    message?: string
  ): Promise<ClientReviewInvitation> {
    validateObjectId(submissionId, 'Submission')
    validateObjectId(inviterId, 'User')
    validateObjectId(inviteeId, 'User')

    // Check if submission exists
    const submission = await Submission.findById(submissionId).lean()
    if (!submission) {
      throw new NotFoundError('Submission')
    }

    // Verify inviter is submission author
    const authorId = submission.authorId instanceof Types.ObjectId
      ? submission.authorId.toString()
      : String(submission.authorId)

    if (authorId !== inviterId) {
      throw new AuthorizationError('Only submission author can send invitations')
    }

    // Prevent self-invitation
    if (inviterId === inviteeId) {
      throw new ConflictError('Cannot invite yourself')
    }

    // Check if invitee exists
    const invitee = await User.findById(inviteeId).lean()
    if (!invitee) {
      throw new NotFoundError('User')
    }

    // Check if invitation already exists
    const existing = await ReviewInvitation.findOne({
      submissionId: toObjectIdOrThrow(submissionId, 'Submission'),
      inviteeId: toObjectIdOrThrow(inviteeId, 'User'),
      status: 'pending',
    }).lean()

    if (existing) {
      throw new ConflictError('Invitation already sent to this reviewer')
    }

    // Create invitation (expires in 7 days)
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 7)

    const invitation = new ReviewInvitation({
      submissionId: toObjectIdOrThrow(submissionId, 'Submission'),
      inviterId: toObjectIdOrThrow(inviterId, 'User'),
      inviteeId: toObjectIdOrThrow(inviteeId, 'User'),
      status: 'pending',
      message,
      expiresAt,
    })

    await invitation.save()

    // Send notification to invitee
    await this.createNotification(
      inviteeId,
      NotificationType.REVIEW,
      'Review Invitation',
      `You've been invited to review a submission`,
      `/submissions/${submissionId}`
    )

    // Queue email notification
    try {
      const { emailQueue } = await import('../jobs/queues.js')
      const submissionTitle = submission.title || 'Untitled Submission'
      // Get inviter name for email
      const inviter = await User.findById(inviterId).lean()
      const inviterName = inviter?.name || 'Someone'
      await emailQueue.add('send-notification-email', {
        email: invitee.email,
        name: invitee.name,
        notification: {
          title: 'Review Invitation',
          message: `${inviterName} invited you to review "${submissionTitle}"`,
          link: `${process.env.APP_URL || 'http://localhost:3000'}/submissions/${submissionId}`,
        },
      })
    } catch (error) {
      console.warn('Failed to queue invitation email:', error)
    }

    // Broadcast WebSocket event
    try {
      const { WebSocketHandlers } = await import('../websocket/handlers.js')
      WebSocketHandlers.broadcastNotification(inviteeId, {
        type: 'review',
        title: 'Review Invitation',
        message: `You've been invited to review a submission`,
        link: `/submissions/${submissionId}`,
      })
    } catch (error) {
      console.warn('WebSocket broadcast failed:', error)
    }

    return toClient<ClientReviewInvitation>(invitation)
  }

  /**
   * Send bulk invitations
   */
  async sendBulkInvitations(
    submissionId: string,
    inviterId: string,
    inviteeIds: string[],
    message?: string
  ): Promise<ClientReviewInvitation[]> {
    validateObjectId(submissionId, 'Submission')
    validateObjectId(inviterId, 'User')

    if (inviteeIds.length === 0) {
      throw new Error('At least one invitee is required')
    }

    if (inviteeIds.length > 10) {
      throw new Error('Cannot send more than 10 invitations at once')
    }

    const invitations: ClientReviewInvitation[] = []

    for (const inviteeId of inviteeIds) {
      try {
        const invitation = await this.sendInvitation(
          submissionId,
          inviterId,
          inviteeId,
          message
        )
        invitations.push(invitation)
      } catch (error) {
        // Continue with other invitations even if one fails
        console.warn(`Failed to send invitation to ${inviteeId}:`, error)
      }
    }

    return invitations
  }

  /**
   * Accept invitation
   */
  async acceptInvitation(invitationId: string, inviteeId: string): Promise<ClientReviewInvitation> {
    validateObjectId(invitationId, 'ReviewInvitation')
    validateObjectId(inviteeId, 'User')

    const invitation = await ReviewInvitation.findById(invitationId).lean()

    if (!invitation) {
      throw new NotFoundError('ReviewInvitation')
    }

    // Verify invitee
    if (invitation.inviteeId.toString() !== inviteeId) {
      throw new AuthorizationError('Not authorized to accept this invitation')
    }

    // Check status
    if (invitation.status !== 'pending') {
      throw new ConflictError(`Invitation is already ${invitation.status}`)
    }

    // Check expiration
    if (new Date() > invitation.expiresAt) {
      throw new ConflictError('Invitation has expired')
    }

    // Update invitation
    const updated = await ReviewInvitation.findByIdAndUpdate(
      invitationId,
      {
        status: 'accepted',
        respondedAt: new Date(),
      },
      { new: true }
    )
      .populate('submissionId', 'title')
      .populate('inviterId', 'name email')
      .populate('inviteeId', 'name email')
      .lean()

    // Add to review queue
    await queueService.addToQueue(invitation.submissionId.toString(), {
      // Queue will be automatically claimed by the invitee
    })

    // Send notification to inviter
    const inviteeName = updated?.inviteeId && typeof updated.inviteeId === 'object' && 'name' in updated.inviteeId
      ? (updated.inviteeId as any).name
      : 'Reviewer'
    await this.createNotification(
      invitation.inviterId.toString(),
      NotificationType.REVIEW,
      'Invitation Accepted',
      `${inviteeName} accepted your review invitation`,
      `/submissions/${invitation.submissionId}`
    )

    // Queue email notification
    try {
      const { emailQueue } = await import('../jobs/queues.js')
      const inviter = await User.findById(invitation.inviterId).lean()
      if (inviter) {
        await emailQueue.add('send-notification-email', {
          email: inviter.email,
          name: inviter.name,
          notification: {
            title: 'Invitation Accepted',
            message: `${inviteeName} accepted your review invitation`,
            link: `${process.env.APP_URL || 'http://localhost:3000'}/submissions/${invitation.submissionId}`,
          },
        })
      }
    } catch (error) {
      console.warn('Failed to queue acceptance email:', error)
    }

    // Broadcast WebSocket event
    try {
      const { WebSocketHandlers } = await import('../websocket/handlers.js')
      WebSocketHandlers.broadcastNotification(invitation.inviterId.toString(), {
        type: 'review',
        title: 'Invitation Accepted',
        message: `${inviteeName} accepted your review invitation`,
        link: `/submissions/${invitation.submissionId}`,
      })
    } catch (error) {
      console.warn('WebSocket broadcast failed:', error)
    }

    return toClient<ClientReviewInvitation>(updated!)
  }

  /**
   * Decline invitation
   */
  async declineInvitation(invitationId: string, inviteeId: string): Promise<ClientReviewInvitation> {
    validateObjectId(invitationId, 'ReviewInvitation')
    validateObjectId(inviteeId, 'User')

    const invitation = await ReviewInvitation.findById(invitationId).lean()

    if (!invitation) {
      throw new NotFoundError('ReviewInvitation')
    }

    // Verify invitee
    if (invitation.inviteeId.toString() !== inviteeId) {
      throw new AuthorizationError('Not authorized to decline this invitation')
    }

    // Check status
    if (invitation.status !== 'pending') {
      throw new ConflictError(`Invitation is already ${invitation.status}`)
    }

    // Update invitation
    const updated = await ReviewInvitation.findByIdAndUpdate(
      invitationId,
      {
        status: 'declined',
        respondedAt: new Date(),
      },
      { new: true }
    )
      .populate('submissionId', 'title')
      .populate('inviterId', 'name email')
      .populate('inviteeId', 'name email')
      .lean()

    // Send notification to inviter
    const declinedInviteeName = updated?.inviteeId && typeof updated.inviteeId === 'object' && 'name' in updated.inviteeId
      ? (updated.inviteeId as any).name
      : 'Reviewer'
    await this.createNotification(
      invitation.inviterId.toString(),
      NotificationType.REVIEW,
      'Invitation Declined',
      `${declinedInviteeName} declined your review invitation`,
      `/submissions/${invitation.submissionId}`
    )

    // Queue email notification
    try {
      const { emailQueue } = await import('../jobs/queues.js')
      const inviter = await User.findById(invitation.inviterId).lean()
      if (inviter) {
        await emailQueue.add('send-notification-email', {
          email: inviter.email,
          name: inviter.name,
          notification: {
            title: 'Invitation Declined',
            message: `${declinedInviteeName} declined your review invitation`,
            link: `${process.env.APP_URL || 'http://localhost:3000'}/submissions/${invitation.submissionId}`,
          },
        })
      }
    } catch (error) {
      console.warn('Failed to queue decline email:', error)
    }

    return toClient<ClientReviewInvitation>(updated!)
  }

  /**
   * Get invitations for a submission (author only)
   */
  async getInvitationsBySubmission(
    submissionId: string,
    inviterId: string
  ): Promise<ClientReviewInvitation[]> {
    validateObjectId(submissionId, 'Submission')
    validateObjectId(inviterId, 'User')

    // Verify ownership
    const submission = await Submission.findById(submissionId).lean()
    if (!submission) {
      throw new NotFoundError('Submission')
    }

    const authorId = submission.authorId instanceof Types.ObjectId
      ? submission.authorId.toString()
      : String(submission.authorId)

    if (authorId !== inviterId) {
      throw new AuthorizationError('Only submission author can view invitations')
    }

    const invitations = await ReviewInvitation.find({
      submissionId: toObjectIdOrThrow(submissionId, 'Submission'),
      inviterId: toObjectIdOrThrow(inviterId, 'User'),
    })
      .populate('inviteeId', 'name email avatar')
      .sort({ createdAt: -1 })
      .lean()

    return toClient<ClientReviewInvitation[]>(invitations)
  }

  /**
   * Get invitations received by user
   */
  async getInvitationsForUser(
    userId: string,
    status?: ReviewInvitationStatus
  ): Promise<ClientReviewInvitation[]> {
    validateObjectId(userId, 'User')

    const query: any = {
      inviteeId: toObjectIdOrThrow(userId, 'User'),
    }

    if (status) {
      query.status = status
    }

    const invitations = await ReviewInvitation.find(query)
      .populate('submissionId', 'title')
      .populate('inviterId', 'name email avatar')
      .sort({ createdAt: -1 })
      .lean()

    return toClient<ClientReviewInvitation[]>(invitations)
  }

  /**
   * Cancel invitation (author only)
   */
  async cancelInvitation(invitationId: string, inviterId: string): Promise<void> {
    validateObjectId(invitationId, 'ReviewInvitation')
    validateObjectId(inviterId, 'User')

    const invitation = await ReviewInvitation.findById(invitationId).lean()

    if (!invitation) {
      throw new NotFoundError('ReviewInvitation')
    }

    // Verify inviter
    if (invitation.inviterId.toString() !== inviterId) {
      throw new AuthorizationError('Only invitation sender can cancel it')
    }

    // Only cancel pending invitations
    if (invitation.status !== 'pending') {
      throw new ConflictError(`Cannot cancel ${invitation.status} invitation`)
    }

    await ReviewInvitation.findByIdAndUpdate(invitationId, {
      status: 'expired', // Mark as expired instead of deleting
    })
  }

  /**
   * Expire old invitations (background job)
   */
  async expireInvitations(): Promise<{ expired: number }> {
    const now = new Date()

    const result = await ReviewInvitation.updateMany(
      {
        status: 'pending',
        expiresAt: { $lt: now },
      },
      {
        status: 'expired',
        respondedAt: now,
      }
    )

    // Send notifications to inviters about expired invitations
    const expiredInvitations = await ReviewInvitation.find({
      status: 'expired',
      respondedAt: now, // Only newly expired ones
    })
      .populate('inviterId', 'name email')
      .lean()

    for (const invitation of expiredInvitations) {
      await this.createNotification(
        invitation.inviterId.toString(),
        NotificationType.REVIEW,
        'Invitation Expired',
        'A review invitation has expired',
        `/submissions/${invitation.submissionId}`
      )
    }

    return { expired: result.modifiedCount || 0 }
  }

  /**
   * Check invitation status
   */
  async checkInvitationStatus(invitationId: string): Promise<ClientReviewInvitation | null> {
    validateObjectId(invitationId, 'ReviewInvitation')

    const invitation = await ReviewInvitation.findById(invitationId)
      .populate('submissionId', 'title')
      .populate('inviterId', 'name email avatar')
      .populate('inviteeId', 'name email avatar')
      .lean()

    return invitation ? toClient<ClientReviewInvitation>(invitation) : null
  }

  /**
   * Helper: Create notification
   */
  private async createNotification(
    userId: string,
    type: string,
    title: string,
    message: string,
    link?: string
  ): Promise<void> {
    try {
      await Notification.create({
        userId: toObjectIdOrThrow(userId, 'User'),
        type,
        title,
        message,
        link,
        read: false,
      })
    } catch (error) {
      console.warn('Failed to create notification:', error)
    }
  }
}

export const invitationService = new InvitationService()
