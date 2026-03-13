/**
 * Custom error classes and error handling utilities
 * Provides standardized error handling across the application
 */

import { TRPCError } from '@trpc/server'

/**
 * Base custom error class
 */
export class AppError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    public details?: Record<string, any>
  ) {
    super(message)
    this.name = this.constructor.name
    Error.captureStackTrace(this, this.constructor)
  }
}

/**
 * Validation error (400)
 */
export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, any>) {
    super(message, 'VALIDATION_ERROR', 400, details)
  }
}

/**
 * Authentication error (401)
 */
export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required', details?: Record<string, any>) {
    super(message, 'AUTHENTICATION_ERROR', 401, details)
  }
}

/**
 * Authorization error (403)
 */
export class AuthorizationError extends AppError {
  constructor(message: string = 'You do not have permission to perform this action', details?: Record<string, any>) {
    super(message, 'AUTHORIZATION_ERROR', 403, details)
  }
}

/**
 * Not found error (404)
 */
export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource', details?: Record<string, any>) {
    super(`${resource} not found`, 'NOT_FOUND', 404, details)
  }
}

/**
 * Conflict error (409)
 */
export class ConflictError extends AppError {
  constructor(message: string, details?: Record<string, any>) {
    super(message, 'CONFLICT', 409, details)
  }
}

/**
 * Rate limit error (429)
 */
export class RateLimitError extends AppError {
  constructor(message: string = 'Too many requests', retryAfter?: number, details?: Record<string, any>) {
    super(message, 'RATE_LIMIT_EXCEEDED', 429, { ...details, retryAfter })
  }
}

/**
 * Internal server error (500)
 */
export class InternalServerError extends AppError {
  constructor(message: string = 'An internal error occurred', details?: Record<string, any>) {
    super(message, 'INTERNAL_ERROR', 500, details)
  }
}

/**
 * Service unavailable error (503)
 */
export class ServiceUnavailableError extends AppError {
  constructor(message: string = 'Service temporarily unavailable', details?: Record<string, any>) {
    super(message, 'SERVICE_UNAVAILABLE', 503, details)
  }
}

/**
 * Convert AppError to TRPCError
 */
export function toTRPCError(error: AppError | Error): TRPCError {
  if (error instanceof AppError) {
    return new TRPCError({
      code: getTRPCCode(error.statusCode),
      message: error.message,
      cause: error,
    })
  }

  return new TRPCError({
    code: 'INTERNAL_SERVER_ERROR',
    message: error.message || 'An unexpected error occurred',
    cause: error,
  })
}

/**
 * Get TRPC error code from HTTP status code
 */
function getTRPCCode(statusCode: number): TRPCError['code'] {
  switch (statusCode) {
    case 400:
      return 'BAD_REQUEST'
    case 401:
      return 'UNAUTHORIZED'
    case 403:
      return 'FORBIDDEN'
    case 404:
      return 'NOT_FOUND'
    case 409:
      return 'CONFLICT'
    case 429:
      return 'TOO_MANY_REQUESTS'
    case 500:
      return 'INTERNAL_SERVER_ERROR'
    case 503:
      return 'INTERNAL_SERVER_ERROR' // TRPC doesn't have SERVICE_UNAVAILABLE
    default:
      return 'INTERNAL_SERVER_ERROR'
  }
}

/**
 * Error response formatter
 */
export interface ErrorResponse {
  error: {
    code: string
    message: string
    details?: Record<string, any>
    timestamp: string
    requestId?: string
  }
}

/**
 * Format error for API response
 */
export function formatErrorResponse(
  error: AppError | Error,
  requestId?: string
): ErrorResponse {
  if (error instanceof AppError) {
    return {
      error: {
        code: error.code,
        message: error.message,
        details: error.details,
        timestamp: new Date().toISOString(),
        requestId,
      },
    }
  }

  return {
    error: {
      code: 'INTERNAL_ERROR',
      message: error.message || 'An unexpected error occurred',
      timestamp: new Date().toISOString(),
      requestId,
    },
  }
}
