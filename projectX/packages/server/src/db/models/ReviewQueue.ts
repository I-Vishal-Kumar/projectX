/**
 * ReviewQueue Model
 * Marketplace/review queue system for available reviews
 */

import mongoose from 'mongoose'
import { Schema, model, Document, Types, Model } from 'mongoose'

export interface IReviewQueue extends Document {
  submissionId: Types.ObjectId
  priority: 'low' | 'medium' | 'high'
  estimatedTimeMinutes: number
  pointsReward: number
  requiredSkills: string[]
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  claimedBy?: Types.ObjectId
  claimedAt?: Date
  expiresAt: Date
  status: 'open' | 'claimed' | 'in_progress' | 'completed' | 'expired'
  createdAt: Date
  updatedAt: Date
}

const ReviewQueueSchema = new Schema<IReviewQueue>(
  {
    submissionId: {
      type: Schema.Types.ObjectId,
      ref: 'Submission',
      required: true,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    estimatedTimeMinutes: {
      type: Number,
      required: true,
      min: 1,
    },
    pointsReward: {
      type: Number,
      required: true,
      min: 0,
      default: 25,
    },
    requiredSkills: {
      type: [String],
      default: [],
    },
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'intermediate',
    },
    claimedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    claimedAt: {
      type: Date,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['open', 'claimed', 'in_progress', 'completed', 'expired'],
      default: 'open',
    },
  },
  {
    timestamps: true,
  }
)

// Indexes for efficient queries
ReviewQueueSchema.index({ status: 1, priority: -1, createdAt: -1 })
ReviewQueueSchema.index({ claimedBy: 1, status: 1 })
ReviewQueueSchema.index({ expiresAt: 1 })
ReviewQueueSchema.index({ submissionId: 1, status: 1 })

export const ReviewQueue = mongoose.models?.["ReviewQueue"] as Model<IReviewQueue> || model<IReviewQueue>('ReviewQueue', ReviewQueueSchema)
