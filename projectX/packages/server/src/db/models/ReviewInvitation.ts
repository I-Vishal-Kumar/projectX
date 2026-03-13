/**
 * ReviewInvitation Model
 * Tracks invitations for specific reviewers to review submissions
 */

import mongoose from 'mongoose'
import { Schema, model, Document, Types, Model } from 'mongoose'

export type ReviewInvitationStatus = 'pending' | 'accepted' | 'declined' | 'expired'

export interface IReviewInvitation extends Document {
  submissionId: Types.ObjectId
  inviterId: Types.ObjectId // Submission author
  inviteeId: Types.ObjectId // Reviewer
  status: ReviewInvitationStatus
  message?: string
  expiresAt: Date
  respondedAt?: Date
  createdAt: Date
  updatedAt: Date
}

const ReviewInvitationSchema = new Schema<IReviewInvitation>(
  {
    submissionId: {
      type: Schema.Types.ObjectId,
      ref: 'Submission',
      required: true,
    },
    inviterId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    inviteeId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined', 'expired'],
      required: true,
      default: 'pending',
    },
    message: {
      type: String,
      maxlength: 1000,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    respondedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
)

// Compound indexes
ReviewInvitationSchema.index({ submissionId: 1, inviteeId: 1 }) // Prevent duplicate invitations
ReviewInvitationSchema.index({ inviterId: 1, status: 1 }) // Get invitations sent by user
ReviewInvitationSchema.index({ inviteeId: 1, status: 1 }) // Get invitations received by user
ReviewInvitationSchema.index({ expiresAt: 1 }) // For expiration queries

export const ReviewInvitation = mongoose.models?.["ReviewInvitation"] as Model<IReviewInvitation> || model<IReviewInvitation>(
  'ReviewInvitation',
  ReviewInvitationSchema
)
