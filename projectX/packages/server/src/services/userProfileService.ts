/**
 * User Profile Service
 * Handles user profile operations
 */

import { UserProfile, User, Submission, Review, ReviewResponse, Points } from '../db/models/index.js'
import {
  NotFoundError,
  AuthorizationError,
} from '../utils/common/errors.js'
import { validateObjectId, toObjectIdOrThrow } from '../utils/common/ids.js'
import { bioSchema, skillsSchema } from '../utils/common/validation.js'
import type { IUserProfile, IUserProfilePreferences } from '../db/models/index.js'
import type { ClientUserProfile } from '../types/client.js'
import { toClient } from '../utils/converters.js'

export interface UserStats {
  totalSubmissions: number
  totalReviews: number
  averageRating: number
  acceptanceRate: number
  totalPoints: number
  reviewPoints: number
  submissionPoints: number
  weeklyPoints: number
}

export interface UpdateProfileInput {
  bio?: string
  skills?: string[]
  expertise?: string[]
  location?: string
  website?: string
  githubUrl?: string
  linkedinUrl?: string
  twitterUrl?: string
}

export interface UpdatePreferencesInput {
  emailNotifications?: boolean
  pushNotifications?: boolean
  publicProfile?: boolean
  showEmail?: boolean
}

export class UserProfileService {
  /**
   * Get or create user profile
   */
  async getOrCreateProfile(userId: string): Promise<IUserProfile> {
    validateObjectId(userId, 'User')
    const userIdObj = toObjectIdOrThrow(userId, 'User')

    let profile = await UserProfile.findOne({ userId: userIdObj }).lean()
    
    if (!profile) {
      // Create default profile
      const newProfile = new UserProfile({
        userId: userIdObj,
        skills: [],
        expertise: [],
        preferences: {
          emailNotifications: true,
          pushNotifications: true,
          publicProfile: true,
          showEmail: false,
        },
        stats: {
          totalSubmissions: 0,
          totalReviews: 0,
          averageReviewRating: 0,
          acceptanceRate: 0,
          upvotesReceived: 0,
        },
        achievements: [],
      })
      await newProfile.save()
      profile = await UserProfile.findOne({ userId: userIdObj }).lean()
    }

    if (!profile) {
      throw new NotFoundError('User Profile')
    }

    return profile as unknown as IUserProfile
  }

  /**
   * Get aggregated stats for a user (submissions, reviews, points, acceptance rate)
   */
  async getStats(
    userId: string,
    options?: { startDate?: Date; endDate?: Date }
  ): Promise<UserStats> {
    validateObjectId(userId, 'User')
    const userIdObj = toObjectIdOrThrow(userId, 'User')
    const dateFilter =
      options?.startDate || options?.endDate
        ? {
            createdAt: {
              ...(options.startDate && { $gte: options.startDate }),
              ...(options.endDate && { $lte: options.endDate }),
            },
          }
        : {}

    const [totalSubmissions, totalReviews, reviewAgg, responsesAsAuthor, pointsDoc] =
      await Promise.all([
        Submission.countDocuments({ authorId: userIdObj, ...dateFilter }),
        Review.countDocuments({ reviewerId: userIdObj, ...dateFilter }),
        Review.aggregate<{ avgRating: number }>([
          { $match: { reviewerId: userIdObj, ...dateFilter } },
          { $group: { _id: null, avgRating: { $avg: '$rating' } } },
        ]),
        ReviewResponse.find({
          authorId: userIdObj,
          ...(Object.keys(dateFilter).length ? dateFilter : {}),
        })
          .lean()
          .then((list) => ({
            total: list.length,
            accepted: list.filter((r) => r.action === 'accepted').length,
          })),
        Points.findOne({ userId: userIdObj }).lean(),
      ])

    const averageRating =
      reviewAgg[0]?.avgRating != null ? Math.round(reviewAgg[0].avgRating * 100) / 100 : 0
    const acceptanceRate =
      responsesAsAuthor.total > 0
        ? Math.round((responsesAsAuthor.accepted / responsesAsAuthor.total) * 10000) / 100
        : 0

    return {
      totalSubmissions,
      totalReviews,
      averageRating,
      acceptanceRate,
      totalPoints: pointsDoc?.totalPoints ?? 0,
      reviewPoints: pointsDoc?.reviewPoints ?? 0,
      submissionPoints: pointsDoc?.submissionPoints ?? 0,
      weeklyPoints: pointsDoc?.weeklyPoints ?? 0,
    }
  }

  /**
   * Get user profile by user ID
   */
  async getProfileByUserId(userId: string): Promise<ClientUserProfile | null> {
    validateObjectId(userId, 'User')
    const userIdObj = toObjectIdOrThrow(userId, 'User')

    const profile = await UserProfile.findOne({ userId: userIdObj }).lean()
    
    return profile ? toClient<ClientUserProfile>(profile) : null
  }

  /**
   * Update user profile
   */
  async updateProfile(
    userId: string,
    input: UpdateProfileInput
  ): Promise<ClientUserProfile> {
    validateObjectId(userId, 'User')
    const userIdObj = toObjectIdOrThrow(userId, 'User')

    // Ensure profile exists
    await this.getOrCreateProfile(userId)

    // Validate input
    const updateData: Partial<IUserProfile> = {}
    
    if (input.bio !== undefined) {
      updateData.bio = input.bio ? bioSchema.parse(input.bio) : undefined
    }
    if (input.skills !== undefined) {
      updateData.skills = skillsSchema.parse(input.skills)
    }
    if (input.expertise !== undefined) {
      updateData.expertise = skillsSchema.parse(input.expertise)
    }
    if (input.location !== undefined) {
      updateData.location = input.location?.trim() || undefined
    }
    if (input.website !== undefined) {
      updateData.website = input.website?.trim() || undefined
    }
    if (input.githubUrl !== undefined) {
      updateData.githubUrl = input.githubUrl?.trim() || undefined
    }
    if (input.linkedinUrl !== undefined) {
      updateData.linkedinUrl = input.linkedinUrl?.trim() || undefined
    }
    if (input.twitterUrl !== undefined) {
      updateData.twitterUrl = input.twitterUrl?.trim() || undefined
    }

    const updated = await UserProfile.findOneAndUpdate(
      { userId: userIdObj },
      updateData,
      { new: true }
    ).lean()

    if (!updated) {
      throw new NotFoundError('User Profile')
    }

    return toClient<ClientUserProfile>(updated)
  }

  /**
   * Update user preferences
   */
  async updatePreferences(
    userId: string,
    input: UpdatePreferencesInput
  ): Promise<ClientUserProfile> {
    validateObjectId(userId, 'User')
    const userIdObj = toObjectIdOrThrow(userId, 'User')

    // Ensure profile exists
    await this.getOrCreateProfile(userId)

    const updateData: Partial<{ preferences: IUserProfilePreferences }> = {
      preferences: {
        emailNotifications: true,
        pushNotifications: true,
        publicProfile: true,
        showEmail: false,
      },
    }

    if (input.emailNotifications !== undefined) {
      updateData.preferences!.emailNotifications = input.emailNotifications
    }
    if (input.pushNotifications !== undefined) {
      updateData.preferences!.pushNotifications = input.pushNotifications
    }
    if (input.publicProfile !== undefined) {
      updateData.preferences!.publicProfile = input.publicProfile
    }
    if (input.showEmail !== undefined) {
      updateData.preferences!.showEmail = input.showEmail
    }

    const profile = await UserProfile.findOne({ userId: userIdObj })
    if (!profile) {
      throw new NotFoundError('User Profile')
    }

    // Update preferences
    if (updateData.preferences) {
      profile.preferences = {
        ...profile.preferences,
        ...updateData.preferences,
      }
      await profile.save()
    }

    const updated = await UserProfile.findOne({ userId: userIdObj }).lean()
    return toClient<ClientUserProfile>(updated!)
  }

  /**
   * Check if user owns profile
   */
  async checkOwnership(userId: string, profileUserId: string): Promise<void> {
    if (userId !== profileUserId) {
      throw new AuthorizationError('You do not have permission to modify this profile')
    }
  }
}

export const userProfileService = new UserProfileService()
