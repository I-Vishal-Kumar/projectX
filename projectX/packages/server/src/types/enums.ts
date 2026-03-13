/**
 * Shared enums and constants
 * These can be used on both server and client
 */

export const UserRole = {
  DEVELOPER: 'developer',
  EMPLOYER: 'employer',
  MODERATOR: 'moderator',
  ADMIN: 'admin',
} as const

export type UserRoleType = (typeof UserRole)[keyof typeof UserRole]

export const SubmissionStatus = {
  PENDING: 'pending',
  IN_REVIEW: 'in_review',
  REVIEWED: 'reviewed',
  ARCHIVED: 'archived',
} as const

export type SubmissionStatusType =
  (typeof SubmissionStatus)[keyof typeof SubmissionStatus]

export const ReviewStatus = {
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
} as const

export type ReviewStatusType = (typeof ReviewStatus)[keyof typeof ReviewStatus]

export const PointTransactionType = {
  REVIEW: 'review',
  SUBMISSION: 'submission',
  ACCEPTANCE: 'acceptance',
  UPVOTE: 'upvote',
} as const

export type PointTransactionTypeType =
  (typeof PointTransactionType)[keyof typeof PointTransactionType]

export const NotificationType = {
  REVIEW: 'review',
  SUBMISSION: 'submission',
  POINTS: 'points',
  LEADERBOARD: 'leaderboard',
} as const

export type NotificationTypeType =
  (typeof NotificationType)[keyof typeof NotificationType]

