/**
 * Pagination utilities
 * Provides standardized pagination handling across the application
 */

import { PAGINATION } from './constants.js'
import type { PaginatedResponse } from '../../types/client.js'

/**
 * Pagination input parameters
 */
export interface PaginationInput {
  page?: number
  limit?: number
}

/**
 * Calculated pagination values
 */
export interface PaginationCalculation {
  page: number
  limit: number
  skip: number
  totalPages: number
}

/**
 * Calculate pagination values (skip, limit, totalPages)
 */
export function calculatePagination(
  input: PaginationInput,
  total: number
): PaginationCalculation {
  const page = Math.max(1, input.page || PAGINATION.DEFAULT_PAGE)
  const limit = Math.min(
    PAGINATION.MAX_LIMIT,
    Math.max(PAGINATION.MIN_LIMIT, input.limit || PAGINATION.DEFAULT_LIMIT)
  )
  const skip = (page - 1) * limit
  const totalPages = Math.ceil(total / limit)

  return {
    page,
    limit,
    skip,
    totalPages,
  }
}

/**
 * Validate pagination input
 */
export function validatePaginationInput(input: PaginationInput): PaginationInput {
  return {
    page: Math.max(1, input.page || PAGINATION.DEFAULT_PAGE),
    limit: Math.min(
      PAGINATION.MAX_LIMIT,
      Math.max(PAGINATION.MIN_LIMIT, input.limit || PAGINATION.DEFAULT_LIMIT)
    ),
  }
}

/**
 * Create standardized pagination response
 */
export function createPaginationResponse<T>(
  data: T[],
  total: number,
  pagination: PaginationCalculation
): PaginatedResponse<T> {
  return {
    data,
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      totalPages: pagination.totalPages,
    },
  }
}

/**
 * Get pagination metadata without data
 */
export function getPaginationMetadata(
  total: number,
  pagination: PaginationCalculation
) {
  return {
    page: pagination.page,
    limit: pagination.limit,
    total,
    totalPages: pagination.totalPages,
    hasNextPage: pagination.page < pagination.totalPages,
    hasPreviousPage: pagination.page > 1,
  }
}
