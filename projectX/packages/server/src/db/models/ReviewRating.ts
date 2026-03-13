/**
 * ReviewRating Model
 * Peer ratings for review quality (1-5)
 */

import mongoose from 'mongoose'
import { Schema, model, Document, Types, Model } from 'mongoose'

export interface IReviewRating extends Document {
  reviewId: Types.ObjectId
  userId: Types.ObjectId // rater
  rating: number // 1-5
  createdAt: Date
}

const ReviewRatingSchema = new Schema<IReviewRating>(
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
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
)

ReviewRatingSchema.index({ reviewId: 1, userId: 1 }, { unique: true })

export const ReviewRating = mongoose.models?.['ReviewRating'] as Model<IReviewRating>   || model<IReviewRating>('ReviewRating', ReviewRatingSchema)
