/**
 * Bull Workers
 * Processes jobs from queues
 */

import { emailQueue, analyticsQueue, cleanupQueue, leaderboardQueue } from './queues.js'
import { emailService } from '../services/emailService.js'
import { leaderboardService } from '../services/leaderboardService.js'
import { scoringService } from '../services/scoringService.js'
import { fileService } from '../services/fileService.js'
import { draftService } from '../services/draftService.js'
import { invitationService } from '../services/invitationService.js'
import type { LeaderboardCategory } from '../db/models/index.js'

// Initialize email service
emailService.initialize()

/**
 * Email Queue Worker
 * Processes email sending jobs
 */
emailQueue.process('send-verification-email', async (job) => {
  const { email, name, token } = job.data
  await emailService.sendVerificationEmail(email, name, token)
})

emailQueue.process('send-password-reset-email', async (job) => {
  const { email, name, token } = job.data
  await emailService.sendPasswordResetEmail(email, name, token)
})

emailQueue.process('send-welcome-email', async (job) => {
  const { email, name } = job.data
  await emailService.sendWelcomeEmail(email, name)
})

emailQueue.process('send-notification-email', async (job) => {
  const { email, name, notification } = job.data
  await emailService.sendNotificationEmail(email, name, notification)
})

emailQueue.process('send-achievement-email', async (job) => {
  const { email, name, achievement } = job.data
  await emailService.sendAchievementEmail(email, name, achievement)
})

emailQueue.process('send-weekly-digest', async (job) => {
  const { email, name, digest } = job.data
  await emailService.sendWeeklyDigest(email, name, digest)
})

/**
 * Analytics Queue Worker
 * Processes analytics computation jobs
 */
analyticsQueue.process('compute-user-analytics', async (job) => {
  const { userId } = job.data
  // Placeholder - analytics service not implemented yet
  console.log(`Computing analytics for user ${userId}`)
})

analyticsQueue.process('compute-submission-analytics', async (job) => {
  const { submissionId } = job.data
  // Placeholder - analytics service not implemented yet
  console.log(`Computing analytics for submission ${submissionId}`)
})

/**
 * Cleanup Queue Worker
 * Processes cleanup and maintenance jobs
 */
cleanupQueue.process('cleanup-orphaned-files', async () => {
  await fileService.cleanupOrphanedFiles()
})

cleanupQueue.process('cleanup-expired-sessions', async () => {
  // Placeholder - session cleanup not implemented yet
  console.log('Cleaning up expired sessions')
})

cleanupQueue.process('cleanup-old-notifications', async () => {
  // Placeholder - notification cleanup not implemented yet
  console.log('Cleaning up old notifications')
})

cleanupQueue.process('cleanup-expired-drafts', async () => {
  const result = await draftService.deleteExpiredDrafts()
  console.log(`Cleaned up ${result.deleted} expired drafts`)
})

cleanupQueue.process('expire-invitations', async () => {
  const result = await invitationService.expireInvitations()
  console.log(`Expired ${result.expired} invitations`)
})

/**
 * Leaderboard Queue Worker
 * Processes leaderboard computation jobs
 */
leaderboardQueue.process('compute-weekly-leaderboard', async (job) => {
  const { category, week, year } = job.data as {
    category: LeaderboardCategory
    week?: number
    year?: number
  }
  
  await leaderboardService.computeWeeklyLeaderboard(category, week, year)
})

leaderboardQueue.process('reset-weekly-points', async () => {
  await scoringService.resetWeeklyPoints()
})

console.log('✅ Bull workers initialized')
