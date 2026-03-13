/**
 * Scheduled Jobs
 * Defines recurring jobs using Bull's repeat feature
 */

import { emailQueue, leaderboardQueue, cleanupQueue } from './queues.js'
import { getWeekNumber } from '../utils/common/datetime.js'

/**
 * Initialize all scheduled jobs
 * Call this function on server startup
 */
export function initializeScheduledJobs(): void {
  // Weekly points reset - Every Monday at 00:00 UTC
  leaderboardQueue.add(
    'reset-weekly-points',
    {},
    {
      repeat: {
        cron: '0 0 * * 1', // Every Monday at 00:00 UTC
        tz: 'UTC',
      },
      jobId: 'reset-weekly-points-recurring',
    }
  )

  // Weekly leaderboard computation - Every Monday at 01:00 UTC
  const categories: Array<'top_reviewers' | 'most_improved' | 'most_active' | 'highest_rated'> = [
    'top_reviewers',
    'most_improved',
    'most_active',
    'highest_rated',
  ]

  categories.forEach((category) => {
    leaderboardQueue.add(
      'compute-weekly-leaderboard',
      { category },
      {
        repeat: {
          cron: '0 1 * * 1', // Every Monday at 01:00 UTC
          tz: 'UTC',
        },
        jobId: `compute-weekly-leaderboard-${category}-recurring`,
      }
    )
  })

  // Weekly digest emails - Every Monday at 08:00 UTC
  emailQueue.add(
    'send-weekly-digest',
    {},
    {
      repeat: {
        cron: '0 8 * * 1', // Every Monday at 08:00 UTC
        tz: 'UTC',
      },
      jobId: 'send-weekly-digest-recurring',
    }
  )

  // Daily cleanup - Every day at 02:00 UTC
  cleanupQueue.add(
    'cleanup-orphaned-files',
    {},
    {
      repeat: {
        cron: '0 2 * * *', // Every day at 02:00 UTC
        tz: 'UTC',
      },
      jobId: 'cleanup-orphaned-files-recurring',
    }
  )

  cleanupQueue.add(
    'cleanup-expired-sessions',
    {},
    {
      repeat: {
        cron: '0 2 * * *', // Every day at 02:00 UTC
        tz: 'UTC',
      },
      jobId: 'cleanup-expired-sessions-recurring',
    }
  )

  cleanupQueue.add(
    'cleanup-old-notifications',
    {},
    {
      repeat: {
        cron: '0 2 * * *', // Every day at 02:00 UTC
        tz: 'UTC',
      },
      jobId: 'cleanup-old-notifications-recurring',
    }
  )

  cleanupQueue.add(
    'cleanup-expired-drafts',
    {},
    {
      repeat: {
        cron: '0 2 * * *', // Every day at 02:00 UTC
        tz: 'UTC',
      },
      jobId: 'cleanup-expired-drafts-recurring',
    }
  )

  cleanupQueue.add(
    'expire-invitations',
    {},
    {
      repeat: {
        cron: '0 2 * * *', // Every day at 02:00 UTC
        tz: 'UTC',
      },
      jobId: 'expire-invitations-recurring',
    }
  )

  console.log('✅ Scheduled jobs initialized')
}

/**
 * Manually trigger weekly leaderboard computation
 * Useful for testing or manual runs
 */
export async function triggerWeeklyLeaderboardComputation(
  category: 'top_reviewers' | 'most_improved' | 'most_active' | 'highest_rated',
  week?: number,
  year?: number
): Promise<void> {
  await leaderboardQueue.add('compute-weekly-leaderboard', {
    category,
    week: week || getWeekNumber(new Date()),
    year: year || new Date().getFullYear(),
  })
}

/**
 * Manually trigger weekly points reset
 */
export async function triggerWeeklyPointsReset(): Promise<void> {
  await leaderboardQueue.add('reset-weekly-points', {})
}
