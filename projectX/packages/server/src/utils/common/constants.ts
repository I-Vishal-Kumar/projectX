/**
 * Shared constants and configuration values
 * Used throughout the codebase for consistency
 */

// Pagination defaults
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MIN_LIMIT: 1,
  MAX_LIMIT: 100,
} as const

// Rate limit defaults (requests per window)
export const RATE_LIMITS = {
  AUTH: {
    WINDOW_MS: 60 * 1000, // 1 minute
    MAX_REQUESTS: 5,
  },
  API: {
    WINDOW_MS: 60 * 1000, // 1 minute
    MAX_REQUESTS: 100,
  },
  FILE_UPLOAD: {
    WINDOW_MS: 60 * 1000, // 1 minute
    MAX_REQUESTS: 10,
  },
  SEARCH: {
    WINDOW_MS: 60 * 1000, // 1 minute
    MAX_REQUESTS: 30,
  },
  IP: {
    WINDOW_MS: 60 * 60 * 1000, // 1 hour
    MAX_REQUESTS: 1000,
  },
} as const

// File size limits (in bytes)
export const FILE_LIMITS = {
  AVATAR: {
    MAX_SIZE: 5 * 1024 * 1024, // 5MB
    ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
  },
  CODE: {
    MAX_SIZE: 10 * 1024 * 1024, // 10MB
    ALLOWED_TYPES: ['text/plain', 'text/x-code'],
  },
  ATTACHMENT: {
    MAX_SIZE: 25 * 1024 * 1024, // 25MB
    ALLOWED_TYPES: ['*/*'], // All types allowed
  },
} as const

// Expiration times (in milliseconds)
export const EXPIRATION = {
  ACCESS_TOKEN: 15 * 60 * 1000, // 15 minutes
  REFRESH_TOKEN: 7 * 24 * 60 * 60 * 1000, // 7 days
  EMAIL_VERIFICATION: 24 * 60 * 60 * 1000, // 24 hours
  PASSWORD_RESET: 60 * 60 * 1000, // 1 hour
  SESSION: 30 * 24 * 60 * 60 * 1000, // 30 days
  REVIEW_INVITATION: 7 * 24 * 60 * 60 * 1000, // 7 days
  REVIEW_QUEUE_ITEM: 3 * 24 * 60 * 60 * 1000, // 3 days
} as const

// Point values for the points system
export const POINTS = {
  SUBMISSION_CREATED: 10,
  REVIEW_COMPLETED: {
    BASE: 25,
    MIN: 25,
    MAX: 100,
  },
  REVIEW_ACCEPTED: 50,
  REVIEW_REJECTED: 10,
  UPVOTE_RECEIVED: 2,
  CODE_IMPROVEMENT_ACCEPTED: 30,
  WEEKLY_TOP_RANKER_BONUS: 200,
  ACHIEVEMENT: {
    COMMON: 50,
    RARE: 100,
    EPIC: 250,
    LEGENDARY: 500,
  },
  // Quality multipliers
  MULTIPLIERS: {
    DETAILED_REVIEW: 1.5, // 500+ words
    MULTIPLE_SUGGESTIONS: 1.3, // 3+ code suggestions
    HIGH_ACCEPTANCE_RATE: 1.2, // 80%+ acceptance
    FAST_RESPONSE: 1.1, // < 24 hours
  },
} as const

// Achievement thresholds
export const ACHIEVEMENT_THRESHOLDS = {
  REVIEWS: {
    FIRST: 1,
    NOVICE: 10,
    EXPERT: 100,
    MASTER: 500,
  },
  SUBMISSIONS: {
    FIRST: 1,
    REGULAR: 10,
    ENTHUSIAST: 50,
  },
  POINTS: {
    NOVICE: 100,
    EXPERT: 1000,
    MASTER: 10000,
    LEGEND: 50000,
  },
  STREAKS: {
    THREE_DAY: 3,
    WEEKLY: 7,
    MONTHLY: 30,
  },
  QUALITY: {
    PERFECT_RATING: 5.0,
    HIGH_ACCEPTANCE: 0.8, // 80%
    HELPED_DEVELOPERS: 50,
  },
} as const

// Code validation limits
export const CODE_LIMITS = {
  MIN_LENGTH: 10,
  MAX_LENGTH: 100000,
  MAX_DESCRIPTION_LENGTH: 5000,
  MAX_TITLE_LENGTH: 200,
} as const

// User profile limits
export const PROFILE_LIMITS = {
  BIO_MAX_LENGTH: 500,
  SKILLS_MAX: 20,
  SKILL_NAME_MAX_LENGTH: 50,
} as const

// Review limits
export const REVIEW_LIMITS = {
  MIN_FEEDBACK_LENGTH: 50,
  MAX_FEEDBACK_LENGTH: 5000,
  MIN_RATING: 1,
  MAX_RATING: 5,
  DETAILED_REVIEW_WORD_COUNT: 500,
} as const
