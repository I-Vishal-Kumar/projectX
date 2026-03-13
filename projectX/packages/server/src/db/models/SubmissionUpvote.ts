/**
 * SubmissionUpvote Model
 * Tracks upvotes on submissions
 */

import mongoose from 'mongoose'
import { Schema, model, Document, Types, Model } from 'mongoose'

export interface ISubmissionUpvote extends Document {
  submissionId: Types.ObjectId
  userId: Types.ObjectId
  createdAt: Date
}

const SubmissionUpvoteSchema = new Schema<ISubmissionUpvote>(
  {
    submissionId: {
      type: Schema.Types.ObjectId,
      ref: 'Submission',
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Only createdAt
  }
)

// Unique compound index to prevent duplicate upvotes
SubmissionUpvoteSchema.index({ submissionId: 1, userId: 1 }, { unique: true })

// Index for counting upvotes by submission
SubmissionUpvoteSchema.index({ submissionId: 1 })

// Index for user's upvote history
SubmissionUpvoteSchema.index({ userId: 1, createdAt: -1 })

export const SubmissionUpvote = mongoose.models.SubmissionUpvote as Model<ISubmissionUpvote> || model<ISubmissionUpvote>(
  'SubmissionUpvote',
  SubmissionUpvoteSchema
)
