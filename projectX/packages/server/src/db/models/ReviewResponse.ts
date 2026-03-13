/**
 * ReviewResponse Model
 * Author's response to a review (accept, reject, or request clarification)
 */

import mongoose from 'mongoose'
import { Schema, model, Document, Types, Model } from 'mongoose'

export type ReviewResponseAction = 'accepted' | 'rejected' | 'requested_clarification'

export interface IReviewResponse extends Document {
  reviewId: Types.ObjectId
  submissionId: Types.ObjectId
  authorId: Types.ObjectId
  action: ReviewResponseAction
  message?: string
  acceptedChanges?: string // Revised code if accepted
  clarificationRequest?: string
  rejectionReason?: string
  createdAt: Date
}

const ReviewResponseSchema = new Schema<IReviewResponse>(
  {
    reviewId: {
      type: Schema.Types.ObjectId,
      ref: 'Review',
      required: true,
    },
    submissionId: {
      type: Schema.Types.ObjectId,
      ref: 'Submission',
      required: true,
    },
    authorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      enum: ['accepted', 'rejected', 'requested_clarification'],
      required: true,
    },
    message: {
      type: String,
      trim: true,
    },
    acceptedChanges: {
      type: String,
    },
    clarificationRequest: {
      type: String,
      trim: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Only createdAt, no updatedAt
  }
)

// Indexes for efficient queries
ReviewResponseSchema.index({ reviewId: 1 }, { unique: true }) // One response per review
ReviewResponseSchema.index({ submissionId: 1, authorId: 1 })
ReviewResponseSchema.index({ authorId: 1, createdAt: -1 })
ReviewResponseSchema.index({ action: 1, createdAt: -1 })

export const ReviewResponse = mongoose.models?.["ReviewResponse"] as Model<IReviewResponse>  || model<IReviewResponse>('ReviewResponse', ReviewResponseSchema)
