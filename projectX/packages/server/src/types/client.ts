/**
 * Client-side types
 * Clean, serializable types without Mongoose Document
 * These can be safely used in UI components
 */

import type {
  UserRoleType,
  SubmissionStatusType,
  ReviewStatusType,
  PointTransactionTypeType,
  NotificationTypeType,
} from './enums.js'

// User Profile types (reusable interfaces)
export interface ClientUserProfilePreferences {
  emailNotifications: boolean
  pushNotifications: boolean
  publicProfile: boolean
  showEmail: boolean
}

export interface ClientUserProfileStats {
  totalSubmissions: number
  totalReviews: number
  averageReviewRating: number
  acceptanceRate: number
  upvotesReceived: number
}

// User types
export interface ClientUser {
  id: string
  email: string
  name: string
  githubUsername?: string
  avatar?: string
  role: UserRoleType
  createdAt: string // ISO date string
  updatedAt: string // ISO date string
}

export interface ClientUserProfile {
  id: string
  userId: string
  bio?: string
  skills: string[]
  expertise: string[]
  location?: string
  website?: string
  githubUrl?: string
  linkedinUrl?: string
  twitterUrl?: string
  preferences: ClientUserProfilePreferences
  stats: ClientUserProfileStats
  achievements: string[]
  createdAt: string
  updatedAt: string
}

// User with profile (extends ClientUser)
export interface ClientUserWithProfile extends ClientUser {
  profile?: ClientUserProfile
}

// Submission types
export interface ClientReviewComment {
  lineNumber?: number
  codeSnippet: string
  comment: string
  suggestion?: string
  filePath?: string
}

export interface ClientSubmission {
  id: string
  authorId: string
  author?: ClientUser // Populated
  title: string
  description: string
  code: string
  githubUrl?: string
  language: string
  status: SubmissionStatusType
  originalCode?: string
  revisedCode?: string
  createdAt: string
  updatedAt: string
}

// Review types
export interface ClientReview {
  id: string
  submissionId: string
  submission?: ClientSubmission // Populated
  reviewerId: string
  reviewer?: ClientUser // Populated
  comments: ClientReviewComment[]
  overallFeedback: string
  rating: number
  status: ReviewStatusType
  createdAt: string
  updatedAt: string
}

// Review Queue types
export interface ClientReviewQueue {
  id: string
  submissionId: string
  submission?: ClientSubmission // Populated
  priority: 'low' | 'medium' | 'high'
  estimatedTimeMinutes: number
  pointsReward: number
  requiredSkills: string[]
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  claimedBy?: string
  claimedByUser?: ClientUser // Populated
  claimedAt?: string
  expiresAt: string
  status: 'open' | 'claimed' | 'in_progress' | 'completed' | 'expired'
  createdAt: string
  updatedAt: string
}

// Review Response types
export interface ClientReviewResponse {
  id: string
  reviewId: string
  review?: ClientReview // Populated
  submissionId: string
  submission?: ClientSubmission // Populated
  authorId: string
  author?: ClientUser // Populated
  action: 'accepted' | 'rejected' | 'requested_clarification'
  message?: string
  acceptedChanges?: string
  clarificationRequest?: string
  rejectionReason?: string
  createdAt: string
}

// Points types
export interface ClientPoints {
  id: string
  userId: string
  user?: ClientUser // Populated
  totalPoints: number
  reviewPoints: number
  submissionPoints: number
  weeklyPoints: number
  lastUpdated: string
  createdAt: string
  updatedAt: string
}

export interface ClientPointTransaction {
  id: string
  userId: string
  amount: number
  type: PointTransactionTypeType
  relatedId?: string
  description?: string
  createdAt: string
}

// Notification types
export interface ClientNotification {
  id: string
  userId: string
  type: NotificationTypeType
  title: string
  message: string
  read: boolean
  link?: string
  createdAt: string
  updatedAt: string
}

// Pagination types
export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination: PaginationMeta
}

// Achievement types
export interface ClientAchievement {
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
  updatedAt: string
}

export interface ClientUserAchievement {
  id: string
  userId: string
  achievementId: string
  achievement?: ClientAchievement // Populated
  unlockedAt: string
  progress?: number
  createdAt: string
  updatedAt: string
}

// Code Diff types
export interface ClientCodeDiffLineChange {
  lineNumber: number
  type: 'added' | 'removed' | 'modified'
  originalContent?: string
  newContent?: string
}

export interface ClientCodeDiff {
  id: string
  submissionId: string
  submission?: ClientSubmission // Populated
  reviewId: string
  review?: ClientReview // Populated
  originalCode: string
  suggestedCode: string
  diff: string
  lineChanges: ClientCodeDiffLineChange[]
  createdAt: string
}

// Submission Tag types
export interface ClientSubmissionTag {
  id: string
  name: string
  slug: string
  description?: string
  category: 'language' | 'framework' | 'topic' | 'difficulty'
  usageCount: number
  createdAt: string
  updatedAt: string
}

// Upvote types
export interface ClientSubmissionUpvote {
  id: string
  submissionId: string
  submission?: ClientSubmission // Populated
  userId: string
  user?: ClientUser // Populated
  createdAt: string
}

export interface ClientReviewUpvote {
  id: string
  reviewId: string
  review?: ClientReview // Populated
  userId: string
  user?: ClientUser // Populated
  createdAt: string
}

// Draft types
export interface ClientDraft {
  id: string
  userId: string
  user?: ClientUser // Populated
  type: 'submission' | 'review'
  content: {
    // Submission draft fields
    title?: string
    description?: string
    code?: string
    language?: string
    tags?: string[]
    githubUrl?: string
    // Review draft fields
    submissionId?: string
    comments?: ClientReviewComment[]
    overallFeedback?: string
    rating?: number
  }
  lastSavedAt: string
  createdAt: string
  updatedAt: string
}

// Message types
export interface ClientMessage {
  id: string
  senderId: string
  sender?: ClientUser
  recipientId: string
  recipient?: ClientUser
  subject?: string
  content: string
  relatedSubmissionId?: string
  relatedReviewId?: string
  read: boolean
  readAt?: string
  createdAt: string
}

// Review Invitation types
export interface ClientReviewInvitation {
  id: string
  submissionId: string
  submission?: ClientSubmission // Populated
  inviterId: string
  inviter?: ClientUser // Populated
  inviteeId: string
  invitee?: ClientUser // Populated
  status: 'pending' | 'accepted' | 'declined' | 'expired'
  message?: string
  expiresAt: string
  respondedAt?: string
  createdAt: string
  updatedAt: string
}

