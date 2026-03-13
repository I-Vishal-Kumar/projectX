/**
 * Response formatters
 * Provides standardized API response formats
 */

import type { PaginatedResponse } from '../../types/client.js'

/**
 * Success response wrapper
 */
export interface SuccessResponse<T> {
  success: true
  data: T
  message?: string
}

/**
 * Error response wrapper
 */
export interface ErrorResponse {
  success: false
  error: {
    code: string
    message: string
    details?: Record<string, any>
  }
}

/**
 * Create success response
 */
export function createSuccessResponse<T>(
  data: T,
  message?: string
): SuccessResponse<T> {
  return {
    success: true,
    data,
    ...(message && { message }),
  }
}

/**
 * Create paginated response
 */
export function createPaginatedResponse<T>(
  data: T[],
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
): PaginatedResponse<T> {
  return {
    data,
    pagination,
  }
}

/**
 * Create error response
 */
export function createErrorResponse(
  code: string,
  message: string,
  details?: Record<string, any>
): ErrorResponse {
  return {
    success: false,
    error: {
      code,
      message,
      ...(details && { details }),
    },
  }
}
