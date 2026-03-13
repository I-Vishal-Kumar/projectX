/**
 * Message Model
 * Direct messaging between users
 */

import mongoose from 'mongoose'
import { Schema, model, Document, Types, Model } from 'mongoose'

export interface IMessage extends Document {
  senderId: Types.ObjectId
  recipientId: Types.ObjectId
  subject?: string
  content: string
  relatedSubmissionId?: Types.ObjectId
  relatedReviewId?: Types.ObjectId
  read: boolean
  readAt?: Date
  createdAt: Date
}

const MessageSchema = new Schema<IMessage>(
  {
    senderId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    recipientId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    subject: {
      type: String,
      maxlength: 200,
      trim: true,
    },
    content: {
      type: String,
      required: true,
      maxlength: 10000,
    },
    relatedSubmissionId: {
      type: Schema.Types.ObjectId,
      ref: 'Submission',
    },
    relatedReviewId: {
      type: Schema.Types.ObjectId,
      ref: 'Review',
    },
    read: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
)

MessageSchema.index({ recipientId: 1, read: 1, createdAt: -1 })
MessageSchema.index({ senderId: 1, createdAt: -1 })
MessageSchema.index({ recipientId: 1, senderId: 1 })

export const Message = mongoose.models?.["Message"] as Model<IMessage> || model<IMessage>('Message', MessageSchema)
