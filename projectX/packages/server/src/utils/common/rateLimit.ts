/**
 * Rate limiting utilities
 * Provides rate limit key generation and window calculations
 */

import { RATE_LIMITS } from './constants.js'

/**
 * Generate rate limit key
 */
export function generateRateLimitKey(
  userId: string | null,
  ipAddress: string,
  endpoint: string
): string {
  if (userId) {
    return `rate_limit:user:${userId}:${endpoint}`
  }
  return `rate_limit:ip:${ipAddress}:${endpoint}`
}

/**
 * Calculate rate limit window
 */
export function calculateRateLimitWindow(windowMs: number): {
  windowStart: Date
  windowEnd: Date
} {
  const now = Date.now()
  const windowStart = new Date(now - (now % windowMs))
  const windowEnd = new Date(windowStart.getTime() + windowMs)

  return { windowStart, windowEnd }
}

/**
 * Get rate limit configuration for endpoint type
 */
export function getRateLimitConfig(
  type: 'auth' | 'api' | 'file_upload' | 'search'
): { windowMs: number; maxRequests: number } {
  switch (type) {
    case 'auth':
      return { windowMs: RATE_LIMITS.AUTH.WINDOW_MS, maxRequests: RATE_LIMITS.AUTH.MAX_REQUESTS }
    case 'file_upload':
      return { windowMs: RATE_LIMITS.FILE_UPLOAD.WINDOW_MS, maxRequests: RATE_LIMITS.FILE_UPLOAD.MAX_REQUESTS }
    case 'search':
      return { windowMs: RATE_LIMITS.SEARCH.WINDOW_MS, maxRequests: RATE_LIMITS.SEARCH.MAX_REQUESTS }
    case 'api':
    default:
      return { windowMs: RATE_LIMITS.API.WINDOW_MS, maxRequests: RATE_LIMITS.API.MAX_REQUESTS }
  }
}

/**
 * Calculate retry after time (seconds)
 */
export function calculateRetryAfter(windowEnd: Date): number {
  const now = new Date()
  const diff = windowEnd.getTime() - now.getTime()
  return Math.ceil(diff / 1000)
}
