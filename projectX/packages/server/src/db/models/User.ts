import mongoose from 'mongoose'
import { Schema, model, Document } from 'mongoose'
import { UserRole, type UserRoleType } from '../../types/enums.js'
import { Model } from 'mongoose'

export interface IUser extends Document {
  email: string
  name: string
  passwordHash?: string
  githubUsername?: string
  githubAccessToken?: string
  avatar?: string
  role: UserRoleType
  emailVerified: boolean
  emailVerificationToken?: string
  emailVerificationExpires?: Date
  passwordResetToken?: string
  passwordResetExpires?: Date
  deletedAt?: Date
  createdAt: Date
  updatedAt: Date
}

const UserSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      select: false, // Don't include in queries by default
    },
    githubUsername: {
      type: String,
      trim: true,
    },
    githubAccessToken: {
      type: String,
      select: false,
    },
    avatar: {
      type: String,
    },
    role: {
      type: String,
      enum: Object.values(UserRole),
      default: UserRole.DEVELOPER,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationToken: {
      type: String,
      select: false,
    },
    emailVerificationExpires: {
      type: Date,
      select: false,
    },
    passwordResetToken: {
      type: String,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
)

// Indexes (email already has unique:true which creates an index)
UserSchema.index({ githubUsername: 1 })
// Text index for full-text search
UserSchema.index({ name: 'text', email: 'text', githubUsername: 'text' })

export const User = mongoose.models?.["User"] as Model<IUser> || model<IUser>('User', UserSchema)

