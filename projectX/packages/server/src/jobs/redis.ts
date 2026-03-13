/**
 * Redis Connection
 * Configures Redis connection for Bull queues
 */

import { Redis } from 'ioredis'

const globalWithRedis = globalThis as typeof globalThis & {
  _redisClient?: Redis
}

/**
 * Get or create Redis client
 * Cached on globalThis to survive Next.js hot reloads in dev mode
 */
export function getRedisClient(): Redis {
  if (globalWithRedis._redisClient) {
    return globalWithRedis._redisClient
  }

  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379'

  const client = new Redis(redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    retryStrategy: (times: number) => {
      const delay = Math.min(times * 50, 2000)
      return delay
    },
  })

  // Bull queues share this client and each attaches listeners,
  // so increase the limit to avoid false "memory leak" warnings
  client.setMaxListeners(20)

  client.on('error', (error: Error) => {
    console.error('Redis connection error:', error)
  })

  client.on('connect', () => {
    console.log('✅ Redis connected successfully')
  })

  globalWithRedis._redisClient = client
  return client
}

/**
 * Close Redis connection
 */
export async function closeRedis(): Promise<void> {
  if (globalWithRedis._redisClient) {
    await globalWithRedis._redisClient.quit()
    globalWithRedis._redisClient = undefined
  }
}
