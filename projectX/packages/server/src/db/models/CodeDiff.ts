/**
 * CodeDiff Model
 * Stores before/after code comparisons for reviews
 */

import mongoose from 'mongoose'
import { Schema, model, Document, Types, Model } from 'mongoose'

export interface ICodeDiffLineChange {
  lineNumber: number
  type: 'added' | 'removed' | 'modified'
  originalContent?: string
  newContent?: string
}

export interface ICodeDiff extends Document {
  submissionId: Types.ObjectId
  reviewId: Types.ObjectId
  originalCode: string
  suggestedCode: string
  diff: string // Unified diff format
  lineChanges: ICodeDiffLineChange[]
  createdAt: Date
}

const CodeDiffLineChangeSchema = new Schema<ICodeDiffLineChange>(
  {
    lineNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    type: {
      type: String,
      enum: ['added', 'removed', 'modified'],
      required: true,
    },
    originalContent: {
      type: String,
    },
    newContent: {
      type: String,
    },
  },
  { _id: false }
)

const CodeDiffSchema = new Schema<ICodeDiff>(
  {
    submissionId: {
      type: Schema.Types.ObjectId,
      ref: 'Submission',
      required: true,
    },
    reviewId: {
      type: Schema.Types.ObjectId,
      ref: 'Review',
      required: true,
    },
    originalCode: {
      type: String,
      required: true,
    },
    suggestedCode: {
      type: String,
      required: true,
    },
    diff: {
      type: String,
      required: true,
    },
    lineChanges: {
      type: [CodeDiffLineChangeSchema],
      default: [],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Only createdAt, no updatedAt
  }
)

// Indexes for efficient queries
CodeDiffSchema.index({ submissionId: 1, reviewId: 1 })
CodeDiffSchema.index({ reviewId: 1 }, { unique: true }) // One diff per review

export const CodeDiff = mongoose.models?.["CodeDiff"] as Model<ICodeDiff> || model<ICodeDiff>('CodeDiff', CodeDiffSchema)
