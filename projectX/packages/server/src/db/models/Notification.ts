import mongoose from 'mongoose'
import { Schema, model, Document, Types, Model } from 'mongoose'
import {
  NotificationType,
  type NotificationTypeType,
} from '../../types/enums.js'

export interface INotification extends Document {
  userId: Types.ObjectId
  type: NotificationTypeType
  title: string
  message: string
  read: boolean
  link?: string
  createdAt: Date
  updatedAt: Date
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: Object.values(NotificationType),
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    read: {
      type: Boolean,
      default: false,
    },
    link: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
)

NotificationSchema.index({ userId: 1, read: 1, createdAt: -1 })
NotificationSchema.index({ userId: 1, createdAt: -1 })

export const Notification = mongoose.models?.["Notification"] as Model<INotification> || model<INotification>(
  'Notification',
  NotificationSchema
)

