/**
 * Bull Queue Definitions
 * Defines all job queues for background processing
 * Cached on globalThis to survive Next.js hot reloads in dev mode
 */

import Queue from 'bull'
import { getRedisClient } from './redis.js'

interface QueueCache {
  emailQueue: Queue.Queue
  analyticsQueue: Queue.Queue
  cleanupQueue: Queue.Queue
  leaderboardQueue: Queue.Queue
}

const globalWithQueues = globalThis as typeof globalThis & {
  _bullQueues?: QueueCache
}

function createQueues(): QueueCache {
  if (globalWithQueues._bullQueues) {
    return globalWithQueues._bullQueues
  }

  const emailQueue = new Queue('email', {
    createClient: () => getRedisClient(),
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      removeOnComplete: {
        age: 24 * 3600,
        count: 1000,
      },
      removeOnFail: {
        age: 7 * 24 * 3600,
      },
    },
  })

  const analyticsQueue = new Queue('analytics', {
    createClient: () => getRedisClient(),
    defaultJobOptions: {
      attempts: 2,
      backoff: {
        type: 'exponential',
        delay: 5000,
      },
      removeOnComplete: {
        age: 24 * 3600,
        count: 500,
      },
      removeOnFail: {
        age: 7 * 24 * 3600,
      },
    },
  })

  const cleanupQueue = new Queue('cleanup', {
    createClient: () => getRedisClient(),
    defaultJobOptions: {
      attempts: 1,
      removeOnComplete: {
        age: 24 * 3600,
        count: 100,
      },
      removeOnFail: {
        age: 7 * 24 * 3600,
      },
    },
  })

  const leaderboardQueue = new Queue('leaderboard', {
    createClient: () => getRedisClient(),
    defaultJobOptions: {
      attempts: 2,
      backoff: {
        type: 'exponential',
        delay: 3000,
      },
      removeOnComplete: {
        age: 7 * 24 * 3600,
        count: 100,
      },
      removeOnFail: {
        age: 7 * 24 * 3600,
      },
    },
  })

  const queues = [emailQueue, analyticsQueue, cleanupQueue, leaderboardQueue]

  queues.forEach((queue) => {
    queue.on('error', (error) => {
      console.error(`Queue ${queue.name} error:`, error)
    })

    queue.on('waiting', (jobId) => {
      console.log(`Job ${jobId} is waiting in queue ${queue.name}`)
    })

    queue.on('active', (job) => {
      console.log(`Job ${job.id} started in queue ${queue.name}`)
    })

    queue.on('completed', (job) => {
      console.log(`Job ${job.id} completed in queue ${queue.name}`)
    })

    queue.on('failed', (job, error) => {
      console.error(`Job ${job?.id} failed in queue ${queue.name}:`, error)
    })
  })

  const cache = { emailQueue, analyticsQueue, cleanupQueue, leaderboardQueue }
  globalWithQueues._bullQueues = cache
  return cache
}

const queues = createQueues()

export const emailQueue = queues.emailQueue
export const analyticsQueue = queues.analyticsQueue
export const cleanupQueue = queues.cleanupQueue
export const leaderboardQueue = queues.leaderboardQueue
