import { Submission, ISubmission, SubmissionUpvote, Review } from '../db/models/index.js'
import { toClient } from '../utils/converters.js'
import type { ClientSubmission, PaginatedResponse } from '../types/client.js'
import { NotFoundError, AuthorizationError } from '../utils/common/errors.js'
import { validateObjectId, toObjectIdOrThrow } from '../utils/common/ids.js'
import { Types } from 'mongoose'

export class SubmissionService {
  async list(filters: {
    status?: string
    authorId?: string
    page?: number
    limit?: number
  }): Promise<PaginatedResponse<ClientSubmission>> {
    const page = filters.page || 1
    const limit = filters.limit || 10
    const skip = (page - 1) * limit

    const query: any = {}
    if (filters.status) query.status = filters.status
    if (filters.authorId) query.authorId = filters.authorId

    const [submissions, total] = await Promise.all([
      Submission.find(query)
        .populate('authorId', 'name email avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Submission.countDocuments(query),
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

  async getById(id: string): Promise<ClientSubmission | null> {
    validateObjectId(id, 'Submission')
    const submission = await Submission.findById(id)
      .populate('authorId', 'name email avatar')
      .lean()
    
    return submission ? toClient<ClientSubmission>(submission) : null
  }

  /**
   * Check if user owns submission
   */
  async checkOwnership(submissionId: string, userId: string): Promise<void> {
    validateObjectId(submissionId, 'Submission')
    validateObjectId(userId, 'User')
    
    const submission = await Submission.findById(submissionId).lean()
    if (!submission) {
      throw new NotFoundError('Submission')
    }

    // Handle ObjectId comparison
    const authorId = submission.authorId instanceof Types.ObjectId
      ? submission.authorId.toString()
      : String(submission.authorId)
    
    if (authorId !== userId) {
      throw new AuthorizationError('You do not have permission to modify this submission')
    }
  }

  async create(data: {
    authorId: string
    title: string
    description: string
    code: string
    language: string
    githubUrl?: string
  }): Promise<ClientSubmission> {
    validateObjectId(data.authorId, 'User')
    const authorIdObj = toObjectIdOrThrow(data.authorId, 'User')

    const submission = new Submission({
      ...data,
      authorId: authorIdObj,
      originalCode: data.code, // Store original for comparison
    })
    const saved = await submission.save()
    const populated = await Submission.findById(saved._id)
      .populate('authorId', 'name email avatar')
      .lean()
    return toClient<ClientSubmission>(populated!)
  }

  async update(
    id: string,
    userId: string,
    updates: Partial<Omit<ISubmission, 'authorId' | '_id' | 'createdAt' | 'updatedAt'>>
  ): Promise<ClientSubmission> {
    validateObjectId(id, 'Submission')
    validateObjectId(userId, 'User')

    // Check ownership
    await this.checkOwnership(id, userId)

    const updated = await Submission.findByIdAndUpdate(id, updates, { new: true })
      .populate('authorId', 'name email avatar')
      .lean()
    
    if (!updated) {
      throw new NotFoundError('Submission')
    }

    return toClient<ClientSubmission>(updated)
  }

  async delete(id: string, userId: string): Promise<void> {
    validateObjectId(id, 'Submission')
    validateObjectId(userId, 'User')

    // Check ownership
    await this.checkOwnership(id, userId)

    const deleted = await Submission.findByIdAndDelete(id)
    if (!deleted) {
      throw new NotFoundError('Submission')
    }
  }

  /**
   * Get trending submissions (most upvotes in last 7 days or by upvote count)
   */
  async getTrending(page: number = 1, limit: number = 20): Promise<PaginatedResponse<ClientSubmission>> {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    const agg = await SubmissionUpvote.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      { $group: { _id: '$submissionId', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $skip: (page - 1) * limit },
      { $limit: limit },
    ])

    const submissionIds = agg.map((r) => r._id)
    const total = await SubmissionUpvote.aggregate<{ total: number }>([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      { $group: { _id: '$submissionId' } },
      { $count: 'total' },
    ]).then((r) => r[0]?.total ?? 0)

    if (submissionIds.length === 0) {
      return { data: [], pagination: { page, limit, total: 0, totalPages: 0 } }
    }

    const submissions = await Submission.find({ _id: { $in: submissionIds } })
      .populate('authorId', 'name email avatar')
      .lean()

    const orderMap = new Map(submissionIds.map((id, i) => [id.toString(), i]))
    const sorted = submissions.sort(
      (a, b) => (orderMap.get((a._id as Types.ObjectId).toString()) ?? 0) - (orderMap.get((b._id as Types.ObjectId).toString()) ?? 0)
    )

    return {
      data: toClient<ClientSubmission[]>(sorted),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    }
  }

  /**
   * Get featured submissions (top-rated by review average rating)
   */
  async getFeatured(page: number = 1, limit: number = 20): Promise<PaginatedResponse<ClientSubmission>> {
    const agg = await Review.aggregate<{ _id: Types.ObjectId; avgRating: number; count: number }>([
      { $group: { _id: '$submissionId', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
      { $match: { count: { $gte: 1 } } },
      { $sort: { avgRating: -1, count: -1 } },
      { $skip: (page - 1) * limit },
      { $limit: limit },
    ])

    const submissionIds = agg.map((r) => r._id)
    if (submissionIds.length === 0) {
      return { data: [], pagination: { page, limit, total: 0, totalPages: 0 } }
    }

    const submissions = await Submission.find({ _id: { $in: submissionIds } })
      .populate('authorId', 'name email avatar')
      .lean()

    const total = await Review.aggregate<{ total: number }>([
      { $group: { _id: '$submissionId' } },
      { $count: 'total' },
    ]).then((r) => r[0]?.total ?? 0)

    const orderMap = new Map(submissionIds.map((id, i) => [id.toString(), i]))
    const sorted = submissions.sort(
      (a, b) => (orderMap.get((a._id as Types.ObjectId).toString()) ?? 0) - (orderMap.get((b._id as Types.ObjectId).toString()) ?? 0)
    )

    return {
      data: toClient<ClientSubmission[]>(sorted),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    }
  }

  /**
   * Get submission analytics (review count, upvote count, average rating)
   */
  async getSubmissionAnalytics(submissionId: string): Promise<{
    reviewCount: number
    upvoteCount: number
    averageRating: number | null
    status: string
  }> {
    validateObjectId(submissionId, 'Submission')
    const subId = toObjectIdOrThrow(submissionId, 'Submission')

    const submission = await Submission.findById(submissionId).select('status').lean()
    if (!submission) throw new NotFoundError('Submission')

    const [reviewCount, upvoteCount, ratingAgg] = await Promise.all([
      Review.countDocuments({ submissionId: subId }),
      SubmissionUpvote.countDocuments({ submissionId: subId }),
      Review.aggregate<{ avgRating: number }>([
        { $match: { submissionId: subId } },
        { $group: { _id: null, avgRating: { $avg: '$rating' } } },
      ]),
    ])

    const averageRating = ratingAgg[0]?.avgRating != null ? Math.round(ratingAgg[0].avgRating * 100) / 100 : null

    return {
      reviewCount,
      upvoteCount,
      averageRating,
      status: submission.status,
    }
  }
}

export const submissionService = new SubmissionService()

