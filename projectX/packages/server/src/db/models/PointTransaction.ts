import mongoose from 'mongoose'
import { Schema, model, Document, Types, Model } from 'mongoose'
import {
  PointTransactionType,
  type PointTransactionTypeType,
} from '../../types/enums.js'

export interface IPointTransaction extends Document {
  userId: Types.ObjectId
  amount: number
  type: PointTransactionTypeType
  relatedId?: Types.ObjectId // Reference to Review or Submission
  description?: string
  createdAt: Date
}

const PointTransactionSchema = new Schema<IPointTransaction>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    type: {
      type: String,
      enum: Object.values(PointTransactionType),
      required: true,
    },
    relatedId: {
      type: Schema.Types.ObjectId,
    },
    description: {
      type: String,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
)

PointTransactionSchema.index({ userId: 1, createdAt: -1 })
PointTransactionSchema.index({ type: 1, createdAt: -1 })

export const PointTransaction = mongoose.models?.["PointTransaction"] as Model<IPointTransaction> || model<IPointTransaction>(
  'PointTransaction',
  PointTransactionSchema
)

