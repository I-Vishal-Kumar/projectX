/**
 * Frontend Type Definitions
 * These types match the backend Client types and extend them for UI-specific needs
 */

// Import types for internal use in this file
import type {
  ClientSubmission as _ClientSubmission,
  ClientUser as _ClientUser,
} from '@workspace/server/types'

// Re-export backend types (when available)
export type {
  ClientUser,
  ClientSubmission,
  ClientReview,
  ClientReviewComment,
  ClientPoints,
  ClientPointTransaction,
  ClientNotification,
  PaginatedResponse,
  PaginationMeta,
} from '@workspace/server/types'

// Re-export enums
export {
  UserRole,
  SubmissionStatus,
  ReviewStatus,
  PointTransactionType,
  NotificationType,
} from '@workspace/server/types'

export type {
  UserRoleType,
  SubmissionStatusType,
  ReviewStatusType,
  PointTransactionTypeType,
  NotificationTypeType,
} from '@workspace/server/types'

// Extended types for UI

export interface UserProfile {
  userId: string
  bio?: string
  skills: string[]
  expertiseLevel: Record<string, 'beginner' | 'intermediate' | 'advanced' | 'expert'>
  location?: string
  website?: string
  socialLinks: {
    github?: string
    linkedin?: string
    twitter?: string
    portfolio?: string
  }
  availabilityStatus: 'available' | 'busy' | 'away'
  preferences: {
    emailNotifications: boolean
    pushNotifications: boolean
    publicProfile: boolean
    showEmail: boolean
  }
  stats: {
    totalSubmissions: number
    totalReviews: number
    averageReviewRating: number
    acceptanceRate: number
    upvotesReceived: number
  }
  achievements: string[] // Achievement IDs
  createdAt: string
  updatedAt: string
}

export interface ReviewInvitation {
  id: string
  submissionId: string
  inviterId: string
  inviteeId: string
  status: 'pending' | 'accepted' | 'declined' | 'expired'
  message?: string
  expiresAt: string
  createdAt: string
  updatedAt: string
}

export interface ReviewQueueItem {
  id: string
  submissionId: string
  submission?: _ClientSubmission
  priority: 'low' | 'medium' | 'high'
  estimatedTimeMinutes: number
  pointsReward: number
  requiredSkills: string[]
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  claimedBy?: string
  claimedAt?: string
  expiresAt: string
  status: 'open' | 'claimed' | 'in_progress' | 'completed' | 'expired'
  createdAt: string
  updatedAt: string
}

export interface ReviewResponse {
  id: string
  reviewId: string
  submissionId: string
  authorId: string
  action: 'accepted' | 'rejected' | 'requested_clarification'
  message?: string
  acceptedChanges?: string
  clarificationRequest?: string
  rejectionReason?: string
  createdAt: string
}

export interface CodeDiff {
  id: string
  submissionId: string
  reviewId: string
  originalCode: string
  suggestedCode: string
  diff: string
  lineChanges: Array<{
    lineNumber: number
    type: 'added' | 'removed' | 'modified'
    originalContent?: string
    newContent?: string
  }>
  createdAt: string
}

export interface Achievement {
  id: string
  name: string
  description: string
  icon: string
  category: 'reviews' | 'submissions' | 'points' | 'streak' | 'quality'
  requirements: {
    type: 'total_reviews' | 'total_submissions' | 'points' | 'streak' | 'rating' | 'acceptance_rate'
    threshold: number
    timeframe?: 'daily' | 'weekly' | 'monthly' | 'all_time'
  }
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
  pointsReward: number
  createdAt: string
}

export interface UserAchievement {
  id: string
  userId: string
  achievementId: string
  achievement?: Achievement
  unlockedAt: string
  progress?: number
}

export interface SubmissionTag {
  id: string
  name: string
  slug: string
  description?: string
  category: 'language' | 'framework' | 'topic' | 'difficulty'
  usageCount: number
  createdAt: string
}

export interface SubmissionUpvote {
  id: string
  submissionId: string
  userId: string
  createdAt: string
}

export interface ReviewUpvote {
  id: string
  reviewId: string
  userId: string
  createdAt: string
}

export interface Follow {
  id: string
  followerId: string
  followingId: string
  createdAt: string
}

export interface Message {
  id: string
  senderId: string
  sender?: _ClientUser
  recipientId: string
  recipient?: _ClientUser
  subject?: string
  content: string
  relatedSubmissionId?: string
  relatedReviewId?: string
  read: boolean
  readAt?: string
  createdAt: string
}

export interface WeeklyLeaderboard {
  id: string
  week: number
  year: number
  category: 'top_reviewers' | 'most_improved' | 'most_active' | 'highest_rated'
  rankings: Array<{
    userId: string
    user?: _ClientUser
    rank: number
    score: number
    change: number
    metadata: Record<string, any>
  }>
  computedAt: string
  periodStart: string
  periodEnd: string
}

export interface EmployerAccess {
  id: string
  employerId: string
  subscriptionTier: 'basic' | 'professional' | 'enterprise'
  subscriptionStatus: 'active' | 'cancelled' | 'expired' | 'trial'
  searchQuota: number
  searchQuotaUsed: number
  subscriptionStartDate: string
  subscriptionEndDate?: string
  paymentMethod?: string
  billingEmail: string
  createdAt: string
  updatedAt: string
}

export interface DeveloperAnalytics {
  id: string
  userId: string
  isPublic: boolean
  skills: string[]
  reviewQualityScore: number
  consistencyScore: number
  problemSolvingScore: number
  averageResponseTime: number
  acceptanceRate: number
  upvoteRatio: number
  languageExpertise: Record<string, number>
  activityMetrics: {
    totalReviews: number
    totalSubmissions: number
    weeklyActivity: number
    monthlyActivity: number
  }
  trends: {
    improvementRate: number
    qualityTrend: 'improving' | 'stable' | 'declining'
  }
  lastUpdated: string
  createdAt: string
}

export interface ActivityLog {
  id: string
  userId: string
  action: 'submission_created' | 'review_created' | 'review_accepted' | 'points_earned' | 'achievement_unlocked'
  entityType: 'submission' | 'review' | 'achievement' | 'points'
  entityId: string
  metadata: Record<string, any>
  createdAt: string
}
