/**
 * Report Model
 * Content reporting (submission, review, user, message)
 */

import mongoose from 'mongoose'
import { Schema, model, Document, Types, Model } from 'mongoose'

export type ReportEntityType = 'submission' | 'review' | 'user' | 'message'
export type ReportReason = 'spam' | 'inappropriate' | 'harassment' | 'plagiarism' | 'other'
export type ReportStatus = 'pending' | 'under_review' | 'resolved' | 'dismissed'

export interface IReport extends Document {
  reporterId: Types.ObjectId
  entityType: ReportEntityType
  entityId: Types.ObjectId
  reason: ReportReason
  description: string
  status: ReportStatus
  resolvedBy?: Types.ObjectId
  resolvedAt?: Date
  createdAt: Date
}

const ReportSchema = new Schema<IReport>(
  {
    reporterId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    entityType: {
      type: String,
      enum: ['submission', 'review', 'user', 'message'],
      required: true,
    },
    entityId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
    reason: {
      type: String,
      enum: ['spam', 'inappropriate', 'harassment', 'plagiarism', 'other'],
      required: true,
    },
    description: {
      type: String,
      required: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: ['pending', 'under_review', 'resolved', 'dismissed'],
      default: 'pending',
    },
    resolvedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    resolvedAt: {
      type: Date,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
)

ReportSchema.index({ status: 1 })
ReportSchema.index({ entityType: 1 })
ReportSchema.index({ reporterId: 1, createdAt: -1 })

export const Report = mongoose.models?.["Report"] as Model<IReport>  || model<IReport>('Report', ReportSchema)
