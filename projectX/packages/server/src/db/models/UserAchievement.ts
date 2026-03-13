/**
 * UserAchievement Model
 * Junction table tracking which achievements users have unlocked
 */

import mongoose from 'mongoose'
import { Schema, model, Document, Types, Model } from 'mongoose'

/**
 * Plain data interface (use for .lean() return types)
 */
export interface IUserAchievementData {
  _id: Types.ObjectId
  userId: Types.ObjectId
  achievementId: Types.ObjectId
  unlockedAt: Date
  progress?: number // Current progress if multi-level achievement (0-100)
  createdAt: Date
  updatedAt: Date
}

/**
 * Document interface (use for Mongoose operations)
 */
export interface IUserAchievement extends Document {
  userId: Types.ObjectId
  achievementId: Types.ObjectId
  unlockedAt: Date
  progress?: number
  createdAt: Date
  updatedAt: Date
}

const UserAchievementSchema = new Schema<IUserAchievement>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    achievementId: {
      type: Schema.Types.ObjectId,
      ref: 'Achievement',
      required: true,
    },
    unlockedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    progress: {
      type: Number,
      min: 0,
      max: 100,
    },
  },
  {
    timestamps: true,
  }
)

// Compound index to ensure one achievement per user
UserAchievementSchema.index({ userId: 1, achievementId: 1 }, { unique: true })

// Index for efficient queries
UserAchievementSchema.index({ userId: 1, unlockedAt: -1 })
UserAchievementSchema.index({ achievementId: 1 })

export const UserAchievement = mongoose.models.UserAchievement as Model<IUserAchievement> || model<IUserAchievement>(
  'UserAchievement',
  UserAchievementSchema
)
