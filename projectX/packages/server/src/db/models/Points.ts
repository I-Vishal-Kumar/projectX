import mongoose from 'mongoose'
import { Schema, model, Document, Types, Model } from 'mongoose'

export interface IPoints extends Document {
  userId: Types.ObjectId
  totalPoints: number
  reviewPoints: number
  submissionPoints: number
  weeklyPoints: number
  lastUpdated: Date
  createdAt: Date
  updatedAt: Date
}

const PointsSchema = new Schema<IPoints>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    totalPoints: {
      type: Number,
      default: 0,
    },
    reviewPoints: {
      type: Number,
      default: 0,
    },
    submissionPoints: {
      type: Number,
      default: 0,
    },
    weeklyPoints: {
      type: Number,
      default: 0,
    },
    lastUpdated: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
)

PointsSchema.index({ totalPoints: -1 })
PointsSchema.index({ weeklyPoints: -1 })

export const Points = mongoose.models?.["Points"] as Model<IPoints> || model<IPoints>('Points', PointsSchema)

