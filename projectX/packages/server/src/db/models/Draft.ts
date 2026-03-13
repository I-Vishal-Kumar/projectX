/**
 * Draft Model
 * Stores draft submissions and reviews
 */

import mongoose from 'mongoose'
import { Schema, model, Document, Types, Model } from 'mongoose'
import type { IReviewComment } from './Review.js'

export type DraftType = 'submission' | 'review'

export interface IDraftContent {
  // Submission draft fields
  title?: string
  description?: string
  code?: string
  language?: string
  tags?: string[]
  githubUrl?: string

  // Review draft fields
  submissionId?: string
  comments?: IReviewComment[]
  overallFeedback?: string
  rating?: number
}

export interface IDraft extends Document {
  userId: Types.ObjectId
  type: DraftType
  content: IDraftContent
  lastSavedAt: Date
  createdAt: Date
  updatedAt: Date
}

const DraftContentSchema = new Schema<IDraftContent>(
  {
    // Submission fields
    title: {
      type: String,
      maxlength: 200,
    },
    description: {
      type: String,
      maxlength: 5000,
    },
    code: {
      type: String,
      maxlength: 100000,
    },
    language: {
      type: String,
      maxlength: 50,
    },
    tags: {
      type: [String],
      default: [],
    },
    githubUrl: {
      type: String,
    },
    // Review fields
    submissionId: {
      type: String,
    },
    comments: {
      type: [
        {
          lineNumber: Number,
          codeSnippet: String,
          comment: String,
          suggestion: String,
        },
      ],
      default: [],
    },
    overallFeedback: {
      type: String,
      maxlength: 5000,
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
    },
  },
  { _id: false }
)


const DraftSchema = new Schema<IDraft>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['submission', 'review'],
      required: true,
    },
    content: {
      type: DraftContentSchema,
      required: true,
    },
    lastSavedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
)

// Compound index for finding drafts by user and type
DraftSchema.index({ userId: 1, type: 1 })

// Index for cleanup of expired drafts
DraftSchema.index({ lastSavedAt: 1 })

// Auto-update lastSavedAt on save
DraftSchema.pre('save', function (next) {
  if (this.isModified('content')) {
    this.lastSavedAt = new Date()
  }
  next()
})

export const Draft = mongoose.models?.["Draft"] as Model<IDraft>  || model<IDraft>('Draft', DraftSchema)
