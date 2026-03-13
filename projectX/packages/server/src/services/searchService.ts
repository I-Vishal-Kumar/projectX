/**
 * Search Service
 * Handles full-text search across submissions, reviews, and users
 */

import {
  Submission,
  Review,
  User,
  SubmissionTag,
  type ISubmission,
  type IReview,
  type IUser,
  type ISubmissionTag,
} from '../db/models/index.js'
import { SubmissionStatus, ReviewStatus } from '../types/enums.js'
import { toClient } from '../utils/converters.js'
import { PAGINATION } from '../utils/common/constants.js'
import { toObjectIdOrThrow } from '../utils/common/ids.js'
import type {
  ClientSubmission,
  ClientReview,
  ClientUser,
  ClientSubmissionTag,
  PaginatedResponse,
} from '../types/client.js'

export interface SearchFilters {
  language?: string
  status?: string
  authorId?: string
  reviewerId?: string
  tags?: string[]
  dateFrom?: Date
  dateTo?: Date
  rating?: number
  minRating?: number
  maxRating?: number
}

export interface UserSearchFilters {
  role?: string
  emailVerified?: boolean
}

export interface ReviewSearchFilters {
  submissionId?: string
  reviewerId?: string
  status?: string
  minRating?: number
  maxRating?: number
}

export class SearchService {
  /**
   * Search submissions with filters
   */
  async searchSubmissions(
    query: string,
    filters: SearchFilters = {},
    page: number = PAGINATION.DEFAULT_PAGE,
    limit: number = PAGINATION.DEFAULT_LIMIT
  ): Promise<PaginatedResponse<ClientSubmission>> {
    const skip = (page - 1) * limit

    // Build search query
    const searchQuery: any = {}

    // Text search
    if (query && query.trim()) {
      searchQuery.$text = { $search: query }
    }

    // Apply filters
    if (filters.language) {
      searchQuery.language = filters.language
    }

    if (filters.status) {
      searchQuery.status = filters.status
    }

    if (filters.authorId) {
      searchQuery.authorId = toObjectIdOrThrow(filters.authorId, 'User')
    }

    if (filters.tags && filters.tags.length > 0) {
      searchQuery.tags = {
        $in: filters.tags.map((tag) => toObjectIdOrThrow(tag, 'SubmissionTag')),
      }
    }

    if (filters.dateFrom || filters.dateTo) {
      searchQuery.createdAt = {}
      if (filters.dateFrom) {
        searchQuery.createdAt.$gte = filters.dateFrom
      }
      if (filters.dateTo) {
        searchQuery.createdAt.$lte = filters.dateTo
      }
    }

    // Build sort - use text score if searching, otherwise by date
    const sort: any = query && query.trim()
      ? { score: { $meta: 'textScore' }, createdAt: -1 }
      : { createdAt: -1 }

    const [submissions, total] = await Promise.all([
      Submission.find(searchQuery)
        .populate('authorId', 'name email avatar')
        .populate('tags', 'name slug category')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Submission.countDocuments(searchQuery),
    ])

    return {
      data: toClient<ClientSubmission[]>(submissions),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    }
  }

  /**
   * Search reviews with filters
   */
  async searchReviews(
    query: string,
    filters: ReviewSearchFilters = {},
    page: number = PAGINATION.DEFAULT_PAGE,
    limit: number = PAGINATION.DEFAULT_LIMIT
  ): Promise<PaginatedResponse<ClientReview>> {
    const skip = (page - 1) * limit

    const searchQuery: any = {}

    // Text search
    if (query && query.trim()) {
      searchQuery.$text = { $search: query }
    }

    // Apply filters
    if (filters.submissionId) {
      searchQuery.submissionId = toObjectIdOrThrow(filters.submissionId, 'Submission')
    }

    if (filters.reviewerId) {
      searchQuery.reviewerId = toObjectIdOrThrow(filters.reviewerId, 'User')
    }

    if (filters.status) {
      searchQuery.status = filters.status
    } else {
      // Default to submitted reviews only
      searchQuery.status = ReviewStatus.SUBMITTED
    }

    if (filters.minRating !== undefined) {
      searchQuery.rating = { ...searchQuery.rating, $gte: filters.minRating }
    }

    if (filters.maxRating !== undefined) {
      searchQuery.rating = { ...searchQuery.rating, $lte: filters.maxRating }
    }

    const sort: any = query && query.trim()
      ? { score: { $meta: 'textScore' }, createdAt: -1 }
      : { createdAt: -1 }

    const [reviews, total] = await Promise.all([
      Review.find(searchQuery)
        .populate('reviewerId', 'name email avatar')
        .populate('submissionId', 'title')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Review.countDocuments(searchQuery),
    ])

    return {
      data: toClient<ClientReview[]>(reviews),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    }
  }

  /**
   * Search users with filters
   */
  async searchUsers(
    query: string,
    filters: UserSearchFilters = {},
    page: number = PAGINATION.DEFAULT_PAGE,
    limit: number = PAGINATION.DEFAULT_LIMIT
  ): Promise<PaginatedResponse<ClientUser>> {
    const skip = (page - 1) * limit

    const searchQuery: any = {}

    // Text search
    if (query && query.trim()) {
      searchQuery.$text = { $search: query }
    }

    // Apply filters
    if (filters.role) {
      searchQuery.role = filters.role
    }

    if (filters.emailVerified !== undefined) {
      searchQuery.emailVerified = filters.emailVerified
    }

    const sort: any = query && query.trim()
      ? { score: { $meta: 'textScore' }, createdAt: -1 }
      : { createdAt: -1 }

    const [users, total] = await Promise.all([
      User.find(searchQuery)
        .select('-passwordHash -emailVerificationToken -passwordResetToken')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(searchQuery),
    ])

    return {
      data: toClient<ClientUser[]>(users),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    }
  }

  /**
   * Autocomplete tags
   */
  async autocompleteTags(
    query: string,
    category?: string,
    limit: number = 10
  ): Promise<ClientSubmissionTag[]> {
    const searchQuery: any = {}

    if (query && query.trim()) {
      searchQuery.$or = [
        { name: { $regex: query, $options: 'i' } },
        { slug: { $regex: query, $options: 'i' } },
      ]
    }

    if (category) {
      searchQuery.category = category
    }

    const tags = await SubmissionTag.find(searchQuery)
      .sort({ usageCount: -1, name: 1 })
      .limit(limit)
      .lean()

    return toClient<ClientSubmissionTag[]>(tags)
  }

  /**
   * Autocomplete users
   */
  async autocompleteUsers(query: string, limit: number = 10): Promise<ClientUser[]> {
    if (!query || !query.trim()) {
      return []
    }

    const searchQuery: any = {
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } },
        { githubUsername: { $regex: query, $options: 'i' } },
      ],
    }

    const users = await User.find(searchQuery)
      .select('name email avatar githubUsername')
      .limit(limit)
      .lean()

    return toClient<ClientUser[]>(users)
  }

  /**
   * Get or create tag
   */
  async getOrCreateTag(
    name: string,
    category: 'language' | 'framework' | 'topic' | 'difficulty',
    description?: string
  ): Promise<ISubmissionTag> {
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')

    let tag = await SubmissionTag.findOne({ slug }).lean<ISubmissionTag>()

    if (!tag) {
      tag = await SubmissionTag.create({
        name: name.trim(),
        slug,
        category,
        description,
        usageCount: 0,
      })
    }

    return tag
  }

  /**
   * Increment tag usage count
   */
  async incrementTagUsage(tagId: string): Promise<void> {
    await SubmissionTag.findByIdAndUpdate(tagId, {
      $inc: { usageCount: 1 },
    })
  }
}

export const searchService = new SearchService()
