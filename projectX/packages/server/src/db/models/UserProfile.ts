/**
 * UserProfile Model
 * Extended user profile with bio, skills, social links, preferences, and stats
 */

import mongoose from 'mongoose'
import { Schema, model, Document, Types, Model } from 'mongoose'

export interface IUserProfilePreferences {
  emailNotifications: boolean
  pushNotifications: boolean
  publicProfile: boolean
  showEmail: boolean
}

export interface IUserProfileStats {
  totalSubmissions: number
  totalReviews: number
  averageReviewRating: number
  acceptanceRate: number
  upvotesReceived: number
}

export interface IUserProfile extends Document {
  userId: Types.ObjectId
  bio?: string
  skills: string[]
  expertise: string[]
  location?: string
  website?: string
  githubUrl?: string
  linkedinUrl?: string
  twitterUrl?: string
  preferences: IUserProfilePreferences
  stats: IUserProfileStats
  achievements: Types.ObjectId[]
  createdAt: Date
  updatedAt: Date
}

const UserProfilePreferencesSchema = new Schema<IUserProfilePreferences>(
  {
    emailNotifications: { type: Boolean, default: true },
    pushNotifications: { type: Boolean, default: true },
    publicProfile: { type: Boolean, default: true },
    showEmail: { type: Boolean, default: false },
  },
  { _id: false }
)

const UserProfileStatsSchema = new Schema<IUserProfileStats>(
  {
    totalSubmissions: { type: Number, default: 0 },
    totalReviews: { type: Number, default: 0 },
    averageReviewRating: { type: Number, default: 0 },
    acceptanceRate: { type: Number, default: 0 },
    upvotesReceived: { type: Number, default: 0 },
  },
  { _id: false }
)

const UserProfileSchema = new Schema<IUserProfile>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    bio: {
      type: String,
      maxlength: 500,
      trim: true,
    },
    skills: {
      type: [String],
      default: [],
      maxlength: 20,
    },
    expertise: {
      type: [String],
      default: [],
      maxlength: 20,
    },
    location: {
      type: String,
      maxlength: 100,
      trim: true,
    },
    website: {
      type: String,
      maxlength: 500,
      trim: true,
    },
    githubUrl: {
      type: String,
      maxlength: 500,
      trim: true,
    },
    linkedinUrl: {
      type: String,
      maxlength: 500,
      trim: true,
    },
    twitterUrl: {
      type: String,
      maxlength: 500,
      trim: true,
    },
    preferences: {
      type: UserProfilePreferencesSchema,
      default: () => ({}),
      required: true,
    },
    stats: {
      type: UserProfileStatsSchema,
      default: () => ({}),
      required: true,
    },
    achievements: {
      type: [Schema.Types.ObjectId],
      ref: 'Achievement',
      default: [],
    },
  },
  {
    timestamps: true,
  }
)


export const UserProfile = mongoose.models.UserProfile as Model<IUserProfile> || model<IUserProfile>('UserProfile', UserProfileSchema)
