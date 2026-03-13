import mongoose from 'mongoose'
import { Schema, model, Document, Types, Model } from 'mongoose'
import { ReviewStatus, type ReviewStatusType } from '../../types/enums.js'

export interface IReviewComment {
  lineNumber?: number
  codeSnippet: string
  comment: string
  suggestion?: string
}

export interface IReview extends Document {
  submissionId: Types.ObjectId
  reviewerId: Types.ObjectId
  comments: IReviewComment[]
  overallFeedback: string
  rating: number
  status: ReviewStatusType
  createdAt: Date
  updatedAt: Date
}

const ReviewCommentSchema = new Schema<IReviewComment>({
  lineNumber: {
    type: Number,
  },
  codeSnippet: {
    type: String,
    required: true,
  },
  comment: {
    type: String,
    required: true,
  },
  suggestion: {
    type: String,
  },
})

const ReviewSchema = new Schema<IReview>(
  {
    submissionId: {
      type: Schema.Types.ObjectId,
      ref: 'Submission',
      required: true,
    },
    reviewerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    comments: {
      type: [ReviewCommentSchema],
      default: [],
    },
    overallFeedback: {
      type: String,
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    status: {
      type: String,
      enum: Object.values(ReviewStatus),
      default: ReviewStatus.DRAFT,
    },
  },
  {
    timestamps: true,
  }
)

// Indexes
ReviewSchema.index({ submissionId: 1, status: 1 })
ReviewSchema.index({ reviewerId: 1, createdAt: -1 })
// Text index for full-text search
ReviewSchema.index({ overallFeedback: 'text', 'comments.comment': 'text', 'comments.suggestion': 'text' })

export const Review = mongoose.models?.["Review"] as Model<IReview> || model<IReview>('Review', ReviewSchema)

