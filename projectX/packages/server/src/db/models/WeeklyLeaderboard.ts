/**
 * WeeklyLeaderboard Model
 * Pre-computed leaderboards for each week and category
 */

import mongoose from 'mongoose'
import { Schema, model, Document, Types, Model } from 'mongoose'

export type LeaderboardCategory = 'top_reviewers' | 'most_improved' | 'most_active' | 'highest_rated'

export interface IWeeklyLeaderboardRanking {
  userId: Types.ObjectId
  rank: number
  score: number
  change: number // Change from previous week
  metadata: Record<string, any> // Category-specific data
}

export interface IWeeklyLeaderboard extends Document {
  week: number // Week number of year (1-52/53)
  year: number
  category: LeaderboardCategory
  rankings: IWeeklyLeaderboardRanking[]
  computedAt: Date
  periodStart: Date
  periodEnd: Date
}

const WeeklyLeaderboardRankingSchema = new Schema<IWeeklyLeaderboardRanking>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rank: {
      type: Number,
      required: true,
    },
    score: {
      type: Number,
      required: true,
    },
    change: {
      type: Number,
      default: 0, // Positive = moved up, negative = moved down
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  { _id: false }
)

const WeeklyLeaderboardSchema = new Schema<IWeeklyLeaderboard>(
  {
    week: {
      type: Number,
      required: true,
      min: 1,
      max: 53,
    },
    year: {
      type: Number,
      required: true,
    },
    category: {
      type: String,
      enum: ['top_reviewers', 'most_improved', 'most_active', 'highest_rated'],
      required: true,
    },
    rankings: {
      type: [WeeklyLeaderboardRankingSchema],
      default: [],
    },
    computedAt: {
      type: Date,
      default: Date.now,
    },
    periodStart: {
      type: Date,
      required: true,
    },
    periodEnd: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
  }
)

// Compound index for efficient lookups
WeeklyLeaderboardSchema.index({ year: 1, week: 1, category: 1 }, { unique: true })
WeeklyLeaderboardSchema.index({ category: 1, year: -1, week: -1 })
WeeklyLeaderboardSchema.index({ computedAt: -1 })

export const WeeklyLeaderboard = mongoose.models?.["WeeklyLeaderboard"] as Model<IWeeklyLeaderboard> || model<IWeeklyLeaderboard>(
  'WeeklyLeaderboard',
  WeeklyLeaderboardSchema
)
