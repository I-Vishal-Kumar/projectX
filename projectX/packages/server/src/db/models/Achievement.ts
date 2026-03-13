/**
 * Achievement Model
 * Defines available achievements that users can unlock
 */

import mongoose from 'mongoose'
import { Schema, model, Document, Model } from 'mongoose'

export type AchievementCategory = 'reviews' | 'submissions' | 'points' | 'streak' | 'quality'
export type AchievementRarity = 'common' | 'rare' | 'epic' | 'legendary'
export type AchievementRequirementType =
  | 'total_reviews'
  | 'total_submissions'
  | 'points'
  | 'streak'
  | 'rating'
  | 'acceptance_rate'

export interface IAchievementRequirement {
  type: AchievementRequirementType
  threshold: number
  timeframe?: 'daily' | 'weekly' | 'monthly' | 'all_time'
}

export interface IAchievement extends Document {
  name: string
  description: string
  icon: string
  category: AchievementCategory
  requirements: IAchievementRequirement
  rarity: AchievementRarity
  pointsReward: number
  createdAt: Date
  updatedAt: Date
}

const AchievementRequirementSchema = new Schema<IAchievementRequirement>(
  {
    type: {
      type: String,
      enum: ['total_reviews', 'total_submissions', 'points', 'streak', 'rating', 'acceptance_rate'],
      required: true,
    },
    threshold: {
      type: Number,
      required: true,
      min: 0,
    },
    timeframe: {
      type: String,
      enum: ['daily', 'weekly', 'monthly', 'all_time'],
      default: 'all_time',
    },
  },
  { _id: false }
)

const AchievementSchema = new Schema<IAchievement>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    icon: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['reviews', 'submissions', 'points', 'streak', 'quality'],
      required: true,
    },
    requirements: {
      type: AchievementRequirementSchema,
      required: true,
    },
    rarity: {
      type: String,
      enum: ['common', 'rare', 'epic', 'legendary'],
      required: true,
      default: 'common',
    },
    pointsReward: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
)

// Indexes for efficient queries
AchievementSchema.index({ category: 1, rarity: 1 })
AchievementSchema.index({ 'requirements.type': 1 })

export const Achievement = mongoose.models?.["Achievement"] as Model<IAchievement> || model<IAchievement>('Achievement', AchievementSchema)
