/**
 * Authentication Service
 * Handles user authentication, registration, password management, and session handling
 */

import { User, UserProfile } from '../db/models/index.js'
import { toObjectIdOrThrow } from '../utils/common/ids.js'
import {
  hashPassword,
  verifyPassword,
  generateTokenPair,
  verifyAccessToken,
  verifyRefreshToken,
  generateSecureToken,
} from '../utils/common/auth.js'
import {
  getEmailVerificationExpiration,
  getPasswordResetExpiration,
} from '../utils/common/datetime.js'
import {
  ValidationError,
  AuthenticationError,
  ConflictError,
  NotFoundError,
} from '../utils/common/errors.js'
import { emailSchema, passwordSchema } from '../utils/common/validation.js'
import { UserRole, type UserRoleType } from '../types/enums.js'
import type { JWTPayload, TokenPair } from '../utils/common/auth.js'

export interface RegisterInput {
  email: string
  password: string
  name: string
  role?: UserRoleType
}

export interface LoginInput {
  email: string
  password: string
}

export interface AuthResult {
  user: {
    id: string
    email: string
    name: string
    role: string
    emailVerified: boolean
  }
  tokens: TokenPair
}

export class AuthService {
  /**
   * Register a new user
   */
  async register(input: RegisterInput): Promise<AuthResult> {
    // Validate input
    const email = emailSchema.parse(input.email)
    const password = passwordSchema.parse(input.password)

    // Check if user already exists
    const existingUser = await User.findOne({ email }).lean()
    if (existingUser) {
      throw new ConflictError('User with this email already exists')
    }

    // Hash password
    const passwordHash = await hashPassword(password)

    // Create user
    const user = new User({
      email,
      name: input.name,
      passwordHash,
      role: input.role || UserRole.DEVELOPER,
      emailVerified: false,
    })

    await user.save()

    // Generate tokens
    const tokens = generateTokenPair({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    })

    // Queue welcome email
    try {
      const { emailQueue } = await import('../jobs/queues.js')
      await emailQueue.add('send-welcome-email', {
        email: user.email,
        name: user.name,
      })
    } catch (error) {
      // Email queue failed, but registration is still successful
      console.warn('Failed to queue welcome email:', error)
    }

    return {
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        role: user.role,
        emailVerified: user.emailVerified || false,
      },
      tokens,
    }
  }

  /**
   * Login user
   */
  async login(input: LoginInput): Promise<AuthResult> {
    // Validate input
    const email = emailSchema.parse(input.email)

    // Find user with password hash (exclude soft-deleted)
    const user = await User.findOne({ email, deletedAt: { $in: [null, undefined] } })
      .select('+passwordHash')
      .lean()
    if (!user) {
      throw new AuthenticationError('Invalid email or password')
    }

    // Check if user has password (OAuth users might not have password)
    if (!user.passwordHash) {
      throw new AuthenticationError('Please use OAuth to login or reset your password')
    }

    // Verify password
    const isValid = await verifyPassword(input.password, user.passwordHash)
    if (!isValid) {
      throw new AuthenticationError('Invalid email or password')
    }

    // Generate tokens
    const tokens = generateTokenPair({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    })

    return {
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        role: user.role,
        emailVerified: user.emailVerified || false,
      },
      tokens,
    }
  }

  /**
   * Verify access token
   */
  verifyToken(token: string): JWTPayload {
    return verifyAccessToken(token)
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshToken(refreshToken: string): Promise<TokenPair> {
    // Verify refresh token
    const payload = verifyRefreshToken(refreshToken)

    // Find user (exclude soft-deleted)
    const user = await User.findOne({
      _id: payload.userId,
      deletedAt: { $in: [null, undefined] },
    }).lean()
    if (!user) {
      throw new NotFoundError('User')
    }

    // Generate new token pair
    return generateTokenPair({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    })
  }

  /**
   * Generate email verification token
   */
  async generateEmailVerificationToken(userId: string): Promise<string> {
    const user = await User.findById(userId).select('+emailVerificationToken +emailVerificationExpires')
    if (!user) {
      throw new NotFoundError('User')
    }

    if (user.emailVerified) {
      throw new ValidationError('Email is already verified')
    }

    const token = generateSecureToken(32)
    const expiresAt = getEmailVerificationExpiration()

    user.emailVerificationToken = token
    user.emailVerificationExpires = expiresAt
    await user.save()

    // Queue verification email
    try {
      const { emailQueue } = await import('../jobs/queues.js')
      await emailQueue.add('send-verification-email', {
        email: user.email,
        name: user.name,
        token,
      })
    } catch (error) {
      // Email queue failed, but token is still generated
      console.warn('Failed to queue verification email:', error)
    }

    return token
  }

  /**
   * Verify email using token
   */
  async verifyEmail(token: string): Promise<void> {
    const user = await User.findOne({
      emailVerificationToken: token,
      emailVerificationExpires: { $gt: new Date() },
    }).select('+emailVerificationToken +emailVerificationExpires')

    if (!user) {
      throw new AuthenticationError('Invalid or expired verification token')
    }

    user.emailVerified = true
    user.emailVerificationToken = undefined
    user.emailVerificationExpires = undefined
    await user.save()
  }

  /**
   * Generate password reset token
   */
  async generatePasswordResetToken(email: string): Promise<string> {
    const emailValid = emailSchema.parse(email)
    const user = await User.findOne({ email: emailValid }).select('+passwordResetToken +passwordResetExpires')

    if (!user) {
      // Don't reveal if user exists for security
      return generateSecureToken(32)
    }

    const token = generateSecureToken(32)
    const expiresAt = getPasswordResetExpiration()

    user.passwordResetToken = token
    user.passwordResetExpires = expiresAt
    await user.save()

    // Queue password reset email
    try {
      const { emailQueue } = await import('../jobs/queues.js')
      await emailQueue.add('send-password-reset-email', {
        email: user.email,
        name: user.name,
        token,
      })
    } catch (error) {
      // Email queue failed, but token is still generated
      console.warn('Failed to queue password reset email:', error)
    }

    return token
  }

  /**
   * Reset password using token
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    const password = passwordSchema.parse(newPassword)

    const user = await User.findOne({
      passwordResetToken: token,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordHash +passwordResetToken +passwordResetExpires')

    if (!user) {
      throw new AuthenticationError('Invalid or expired reset token')
    }

    // Hash new password
    const passwordHash = await hashPassword(password)

    user.passwordHash = passwordHash
    user.passwordResetToken = undefined
    user.passwordResetExpires = undefined
    await user.save()
  }

  /**
   * Change password (for authenticated users)
   */
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const user = await User.findById(userId).select('+passwordHash')
    if (!user) {
      throw new NotFoundError('User')
    }

    if (!user.passwordHash) {
      throw new ValidationError('No password set for this account')
    }

    // Verify current password
    const isValid = await verifyPassword(currentPassword, user.passwordHash)
    if (!isValid) {
      throw new AuthenticationError('Current password is incorrect')
    }

    // Hash new password
    const newPasswordValid = passwordSchema.parse(newPassword)
    const passwordHash = await hashPassword(newPasswordValid)
    user.passwordHash = passwordHash
    await user.save()
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: string) {
    const user = await User.findById(userId).lean()
    if (!user) {
      throw new NotFoundError('User')
    }
    return user
  }

  /**
   * Update account settings (email, name)
   */
  async updateSettings(
    userId: string,
    updates: { email?: string; name?: string }
  ): Promise<{ email: string; name: string }> {
    const user = await User.findById(userId)
    if (!user) {
      throw new NotFoundError('User')
    }

    if (updates.email !== undefined) {
      const email = emailSchema.parse(updates.email)
      const existing = await User.findOne({ email, _id: { $ne: user._id } }).lean()
      if (existing) {
        throw new ConflictError('Email is already in use')
      }
      user.email = email
      user.emailVerified = false
    }

    if (updates.name !== undefined) {
      const name = updates.name.trim()
      if (name.length < 1) throw new ValidationError('Name cannot be empty')
      user.name = name
    }

    await user.save()
    return { email: user.email, name: user.name }
  }

  /**
   * Soft-delete account: anonymize user and remove profile
   */
  async deleteAccount(userId: string): Promise<void> {
    const user = await User.findById(userId)
    if (!user) {
      throw new NotFoundError('User')
    }

    const deletedEmail = `deleted_${userId}@deleted.local`
    const deletedName = 'Deleted User'

    user.email = deletedEmail
    user.name = deletedName
    user.passwordHash = undefined
    user.emailVerified = false
    user.emailVerificationToken = undefined
    user.emailVerificationExpires = undefined
    user.passwordResetToken = undefined
    user.passwordResetExpires = undefined
    user.deletedAt = new Date()
    await user.save()

    await UserProfile.deleteOne({ userId: toObjectIdOrThrow(userId, 'User') })
  }
}

export const authService = new AuthService()
