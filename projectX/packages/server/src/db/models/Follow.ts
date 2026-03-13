/**
 * Follow Model
 * User following system (followerId follows followingId)
 */

import mongoose from 'mongoose'
import { Schema, model, Document, Types, Model } from 'mongoose'

export interface IFollow extends Document {
  followerId: Types.ObjectId
  followingId: Types.ObjectId
  createdAt: Date
}

const FollowSchema = new Schema<IFollow>(
  {
    followerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    followingId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
)

FollowSchema.index({ followerId: 1, followingId: 1 }, { unique: true })
FollowSchema.index({ followerId: 1 })
FollowSchema.index({ followingId: 1 })

export const Follow = (mongoose.models?.["Follow"] as Model<IFollow> ) || model<IFollow>('Follow', FollowSchema)
