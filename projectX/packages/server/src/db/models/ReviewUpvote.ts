/**
 * ReviewUpvote Model
 * Tracks upvotes on reviews
 */

import mongoose from 'mongoose'
import { Schema, model, Document, Types, Model } from 'mongoose'

export interface IReviewUpvote extends Document {
  reviewId: Types.ObjectId
  userId: Types.ObjectId
  createdAt: Date
}

const ReviewUpvoteSchema = new Schema<IReviewUpvote>(
  {
    reviewId: {
      type: Schema.Types.ObjectId,
      ref: 'Review',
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
ReviewUpvoteSchema.index({ reviewId: 1, userId: 1 }, { unique: true })

// Index for user's upvote history
ReviewUpvoteSchema.index({ userId: 1, createdAt: -1 })

export const ReviewUpvote = mongoose.models?.["ReviewUpvote"] as Model<IReviewUpvote> || model<IReviewUpvote>('ReviewUpvote', ReviewUpvoteSchema)
