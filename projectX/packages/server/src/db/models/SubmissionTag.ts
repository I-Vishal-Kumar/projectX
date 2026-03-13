/**
 * SubmissionTag Model
 * Tags for categorizing submissions (language, framework, topic, difficulty)
 */

import mongoose from 'mongoose'
import { Schema, model, Document, Model } from 'mongoose'

export type SubmissionTagCategory = 'language' | 'framework' | 'topic' | 'difficulty'

export interface ISubmissionTag extends Document {
  name: string
  slug: string
  description?: string
  category: SubmissionTagCategory
  usageCount: number
  createdAt: Date
  updatedAt: Date
}

const SubmissionTagSchema = new Schema<ISubmissionTag>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      lowercase: true,
    },
    description: {
      type: String,
      maxlength: 500,
      trim: true,
    },
    category: {
      type: String,
      enum: ['language', 'framework', 'topic', 'difficulty'],
      required: true,
    },
    usageCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
)

// Indexes for efficient queries
SubmissionTagSchema.index({ category: 1, usageCount: -1 })

// Helper method to generate slug from name
SubmissionTagSchema.pre('save', function (next) {
  if (this.isNew || this.isModified('name')) {
    this.slug = this.name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '') // Remove special characters
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
  }
  next()
})

export const SubmissionTag = mongoose.models?.SubmissionTag as Model<ISubmissionTag> || model<ISubmissionTag>('SubmissionTag', SubmissionTagSchema)
