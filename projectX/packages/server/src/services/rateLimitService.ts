/**
 * Rate Limit Service
 * Provides Redis-backed sliding window rate limiting
 */

import { getRedisClient } from '../jobs/redis.js'
import {
  generateRateLimitKey,
  getRateLimitConfig,
  calculateRetryAfter,
} from '../utils/common/rateLimit.js'

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  limit: number
  resetAt: Date
  retryAfter?: number
}

class RateLimitService {
  /**
   * Check if a request is allowed under rate limits
   */
  async checkRateLimit(
    userId: string | null,
    ipAddress: string,
    endpoint: 'auth' | 'api' | 'file_upload' | 'search'
  ): Promise<RateLimitResult> {
    const redis = getRedisClient()
    const key = generateRateLimitKey(userId, ipAddress, endpoint)
    const config = getRateLimitConfig(endpoint)

    const windowMs = config.windowMs
    const maxRequests = config.maxRequests

    const now = Date.now()
    const windowStart = now - windowMs
    const windowEnd = new Date(now + windowMs)

    // Use sorted set: remove expired entries, count current, add new
    const pipeline = redis.pipeline()
    // Remove entries outside the window
    pipeline.zremrangebyscore(key, 0, windowStart)
    // Count entries in current window
    pipeline.zcard(key)
    // Set TTL on the key
    pipeline.pexpire(key, windowMs)

    const results = await pipeline.exec()
    const currentCount = (results?.[1]?.[1] as number) || 0

    const allowed = currentCount < maxRequests
    const remaining = Math.max(0, maxRequests - currentCount - (allowed ? 1 : 0))

    if (allowed) {
      // Add the current request to the window
      await redis.zadd(key, now, `${now}-${Math.random()}`)
      await redis.pexpire(key, windowMs)
    }

    const result: RateLimitResult = {
      allowed,
      remaining,
      limit: maxRequests,
      resetAt: windowEnd,
    }

    if (!allowed) {
      result.retryAfter = calculateRetryAfter(windowEnd)
    }

    return result
  }

  /**
   * Increment the rate limit counter for a key (manual increment)
   */
  async incrementCounter(
    userId: string | null,
    ipAddress: string,
    endpoint: 'auth' | 'api' | 'file_upload' | 'search'
  ): Promise<number> {
    const redis = getRedisClient()
    const key = generateRateLimitKey(userId, ipAddress, endpoint)
    const config = getRateLimitConfig(endpoint)

    const now = Date.now()
    await redis.zadd(key, now, `${now}-${Math.random()}`)
    await redis.pexpire(key, config.windowMs)

    // Clean and count
    const windowStart = now - config.windowMs
    await redis.zremrangebyscore(key, 0, windowStart)
    const count = await redis.zcard(key)

    return count
  }

  /**
   * Reset rate limit for a specific key
   */
  async resetLimit(
    userId: string | null,
    ipAddress: string,
    endpoint: 'auth' | 'api' | 'file_upload' | 'search'
  ): Promise<void> {
    const redis = getRedisClient()
    const key = generateRateLimitKey(userId, ipAddress, endpoint)
    await redis.del(key)
  }

  /**
   * Get current usage for a key without incrementing
   */
  async getUsage(
    userId: string | null,
    ipAddress: string,
    endpoint: 'auth' | 'api' | 'file_upload' | 'search'
  ): Promise<{ count: number; limit: number; remaining: number }> {
    const redis = getRedisClient()
    const key = generateRateLimitKey(userId, ipAddress, endpoint)
    const config = getRateLimitConfig(endpoint)

    const now = Date.now()
    const windowStart = now - config.windowMs

    await redis.zremrangebyscore(key, 0, windowStart)
    const count = await redis.zcard(key)

    return {
      count,
      limit: config.maxRequests,
      remaining: Math.max(0, config.maxRequests - count),
    }
  }
}

export const rateLimitService = new RateLimitService()
export { RateLimitService }
