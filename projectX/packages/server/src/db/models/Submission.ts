import mongoose from 'mongoose'
import { Schema, model, Document, Types, Model } from 'mongoose'
import {
  SubmissionStatus,
  type SubmissionStatusType,
} from '../../types/enums.js'

export interface ISubmission extends Document {
  authorId: Types.ObjectId
  title: string
  description: string
  code: string
  githubUrl?: string
  language: string
  tags: Types.ObjectId[] // References to SubmissionTag
  status: SubmissionStatusType
  originalCode?: string // For before/after comparison
  revisedCode?: string
  createdAt: Date
  updatedAt: Date
}

const SubmissionSchema = new Schema<ISubmission>(
  {
    authorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    code: {
      type: String,
      default: '',
    },
    githubUrl: {
      type: String,
    },
    language: {
      type: String,
      required: true,
    },
    tags: {
      type: [Schema.Types.ObjectId],
      ref: 'SubmissionTag',
      default: [],
    },
    status: {
      type: String,
      enum: Object.values(SubmissionStatus),
      default: SubmissionStatus.PENDING,
    },
    originalCode: {
      type: String,
    },
    revisedCode: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
)

// Indexes for better query performance
SubmissionSchema.index({ authorId: 1, status: 1 })
SubmissionSchema.index({ status: 1, createdAt: -1 })
SubmissionSchema.index({ tags: 1 })
SubmissionSchema.index({ language: 1 })
// Text index for full-text search
SubmissionSchema.index({ title: 'text', description: 'text', code: 'text' }, { language_override: 'none' })

export const Submission = mongoose.models?.["Submission"] as Model<ISubmission>  || model<ISubmission>('Submission', SubmissionSchema)

