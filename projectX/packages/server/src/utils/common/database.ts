/**
 * Database operation utilities
 * Provides common database helpers and query patterns
 */

import { Types } from 'mongoose'
import { calculatePagination, type PaginationInput } from './pagination.js'
import { NotFoundError, AuthorizationError } from './errors.js'
import type { PaginatedResponse } from '../../types/client.js'

/**
 * Check if user owns a resource
 */
export async function checkOwnership<T extends { authorId?: Types.ObjectId | string; userId?: Types.ObjectId | string }>(
  resource: T | null,
  userId: string,
  resourceName: string = 'Resource'
): Promise<void> {
  if (!resource) {
    throw new NotFoundError(resourceName)
  }

  const ownerId = resource.authorId || resource.userId
  if (!ownerId) {
    throw new AuthorizationError('Resource ownership cannot be determined')
  }

  const ownerIdString = ownerId instanceof Types.ObjectId ? ownerId.toString() : ownerId
  if (ownerIdString !== userId) {
    throw new AuthorizationError(`You do not have permission to access this ${resourceName.toLowerCase()}`)
  }
}

/**
 * Get resource owner ID
 */
export function getResourceOwnerId<T extends { authorId?: Types.ObjectId | string; userId?: Types.ObjectId | string }>(
  resource: T
): string | null {
  const ownerId = resource.authorId || resource.userId
  if (!ownerId) return null
  return ownerId instanceof Types.ObjectId ? ownerId.toString() : ownerId
}

/**
 * Paginated query helper
 */
export async function paginatedQuery<T>(
  model: any,
  query: any,
  pagination: PaginationInput,
  populate?: string | string[],
  sort: any = { createdAt: -1 }
): Promise<PaginatedResponse<T>> {
  const [data, total] = await Promise.all([
    model
      .find(query)
      .populate(populate)
      .sort(sort)
      .skip(calculatePagination(pagination, 0).skip)
      .limit(calculatePagination(pagination, 0).limit)
      .lean(),
    model.countDocuments(query),
  ])

  const paginationCalc = calculatePagination(pagination, total)
  return {
    data: data as T[],
    pagination: {
      page: paginationCalc.page,
      limit: paginationCalc.limit,
      total,
      totalPages: paginationCalc.totalPages,
    },
  }
}

/**
 * Find or throw not found
 */
export async function findOrThrowNotFound<T>(
  model: any,
  id: string,
  resourceName: string = 'Resource',
  populate?: string | string[]
): Promise<T> {
  const query = model.findById(id)
  if (populate) {
    query.populate(populate)
  }
  const result = await query.lean()
  
  if (!result) {
    throw new NotFoundError(resourceName)
  }
  
  return result as T
}

/**
 * Check if document exists
 */
export async function exists(model: any, query: any): Promise<boolean> {
  const count = await model.countDocuments(query)
  return count > 0
}

/**
 * Soft delete helper (if model has deletedAt field)
 */
export async function softDelete(
  model: any,
  id: string,
  userId: string
): Promise<void> {
  await model.findByIdAndUpdate(id, {
    deletedAt: new Date(),
    deletedBy: userId,
  })
}

/**
 * Restore soft deleted document
 */
export async function restore(model: any, id: string): Promise<void> {
  await model.findByIdAndUpdate(id, {
    $unset: { deletedAt: 1, deletedBy: 1 },
  })
}

/**
 * Build date range query
 */
export function buildDateRangeQuery(
  startDate?: string | Date,
  endDate?: string | Date
): any {
  const query: any = {}
  
  if (startDate || endDate) {
    query.createdAt = {}
    if (startDate) {
      query.createdAt.$gte = new Date(startDate)
    }
    if (endDate) {
      query.createdAt.$lte = new Date(endDate)
    }
  }
  
  return query
}

/**
 * Build search query for text fields
 */
export function buildTextSearchQuery(
  searchTerm: string,
  fields: string[]
): any {
  if (!searchTerm || fields.length === 0) return {}
  
  return {
    $or: fields.map((field) => ({
      [field]: { $regex: searchTerm, $options: 'i' },
    })),
  }
}
