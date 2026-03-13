/**
 * Query builder utilities
 * Provides common query patterns for database operations
 */

import { Types } from 'mongoose'

/**
 * Build filter query from input
 */
export function buildFilterQuery<T extends Record<string, any>>(
  filters: Partial<T>,
  fieldMappings?: Record<string, string>
): any {
  const query: any = {}

  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === null) continue

    const fieldName = fieldMappings?.[key] || key

    // Handle array values
    if (Array.isArray(value)) {
      if (value.length > 0) {
        query[fieldName] = { $in: value }
      }
      continue
    }

    // Handle date ranges
    if (key.includes('Date') || key.includes('date')) {
      if (typeof value === 'object' && 'start' in value && 'end' in value) {
        query[fieldName] = {
          $gte: new Date(value.start),
          $lte: new Date(value.end),
        }
        continue
      }
    }

    // Default: exact match
    query[fieldName] = value
  }

  return query
}

/**
 * Build sort query
 */
export function buildSortQuery(
  sortBy?: string,
  sortOrder: 'asc' | 'desc' = 'desc'
): any {
  if (!sortBy) {
    return { createdAt: -1 } // Default sort
  }

  return {
    [sortBy]: sortOrder === 'asc' ? 1 : -1,
  }
}

/**
 * Build text search query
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

/**
 * Build date range query
 */
export function buildDateRangeQuery(
  startDate?: string | Date,
  endDate?: string | Date,
  field: string = 'createdAt'
): any {
  const query: any = {}

  if (startDate || endDate) {
    query[field] = {}
    if (startDate) {
      query[field].$gte = new Date(startDate)
    }
    if (endDate) {
      query[field].$lte = new Date(endDate)
    }
  }

  return Object.keys(query).length > 0 ? query : {}
}

/**
 * Build ObjectId filter query
 */
export function buildObjectIdQuery(
  field: string,
  value: string | Types.ObjectId | string[] | Types.ObjectId[]
): any {
  if (Array.isArray(value)) {
    const objectIds = value.map((id) =>
      id instanceof Types.ObjectId ? id : new Types.ObjectId(id)
    )
    return { [field]: { $in: objectIds } }
  }

  const objectId = value instanceof Types.ObjectId ? value : new Types.ObjectId(value)
  return { [field]: objectId }
}

/**
 * Combine multiple queries with AND logic
 */
export function combineQueries(...queries: any[]): any {
  return queries.reduce((acc, query) => ({ ...acc, ...query }), {})
}

/**
 * Build status filter query
 */
export function buildStatusQuery(status?: string | string[]): any {
  if (!status) return {}
  if (Array.isArray(status)) {
    return { status: { $in: status } }
  }
  return { status }
}
