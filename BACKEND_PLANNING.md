# 🔧 Backend Planning Document - Project X

This document outlines the complete backend architecture, database models, functionalities, APIs, and services needed for the Project X platform.

## 📌 Phase 1 Implementation Status: ✅ COMPLETE

**All Phase 1 MVP features have been implemented and are ready for use.**

### Completed Components:
- ✅ **Authentication System**: Complete auth service, router, and User model enhancements
- ✅ **User Profile System**: UserProfile model, service, and all profile management procedures
- ✅ **Submission System**: Full CRUD operations, queue integration, and ownership validation
- ✅ **Review System**: Review responses (accept/reject/clarification), ReviewResponse model
- ✅ **Review Queue System**: Complete marketplace with queueService, matching, and claim/release
- ✅ **Leaderboard System**: All category calculations (Top Reviewers, Most Improved, Most Active, Highest Rated)
- ✅ **Notification System**: Complete CRUD operations and preference management
- ✅ **Points System**: Scoring service with award points, transactions, and user points tracking

---

## 📊 Table of Contents
1. [Database Models](#database-models)
2. [API Endpoints / tRPC Procedures](#api-endpoints--trpc-procedures)
3. [Services Layer](#services-layer)
4. [Business Logic & Functionalities](#business-logic--functionalities)
5. [Authentication & Authorization](#authentication--authorization)
6. [Real-time Features](#real-time-features)
7. [Background Jobs & Workers](#background-jobs--workers)
8. [Third-party Integrations](#third-party-integrations)
9. [Performance & Optimization](#performance--optimization)
10. [Security Considerations](#security-considerations)
11. [Data Validation & Error Handling](#data-validation--error-handling)

---

## 🗄️ Database Models

### Existing Models ✅
1. **User** - Basic user account (enhanced with passwordHash, emailVerified fields)
2. **Submission** - Code submissions
3. **Review** - Code reviews with comments
4. **Points** - User points aggregation
5. **PointTransaction** - Points transaction history
6. **Notification** - User notifications

### Phase 1 Models ✅ COMPLETED

#### 1. **UserProfile** ✅ (Extended User Information)
```typescript
interface IUserProfile {
  userId: ObjectId
  bio?: string
  skills: string[] // Programming languages, frameworks
  expertiseLevel: { [skill: string]: 'beginner' | 'intermediate' | 'advanced' | 'expert' }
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
  achievements: ObjectId[] // References to Achievement documents
  createdAt: Date
  updatedAt: Date
}
```

#### 2. **ReviewInvitation**
```typescript
interface IReviewInvitation {
  submissionId: ObjectId
  inviterId: ObjectId // Submission author
  inviteeId: ObjectId // Reviewer
  status: 'pending' | 'accepted' | 'declined' | 'expired'
  message?: string
  expiresAt: Date
  createdAt: Date
  updatedAt: Date
}
```

#### 3. **ReviewQueue** ✅ (Marketplace for Available Reviews)
```typescript
interface IReviewQueue {
  submissionId: ObjectId
  priority: 'low' | 'medium' | 'high'
  estimatedTimeMinutes: number
  pointsReward: number
  requiredSkills: string[]
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  claimedBy?: ObjectId // Reviewer who claimed it
  claimedAt?: Date
  expiresAt: Date
  status: 'open' | 'claimed' | 'in_progress' | 'completed' | 'expired'
  createdAt: Date
  updatedAt: Date
}
```

#### 4. **ReviewResponse** ✅ (Author's Response to Review)
```typescript
interface IReviewResponse {
  reviewId: ObjectId
  submissionId: ObjectId
  authorId: ObjectId
  action: 'accepted' | 'rejected' | 'requested_clarification'
  message?: string
  acceptedChanges?: string // Revised code if accepted
  clarificationRequest?: string
  rejectionReason?: string
  createdAt: Date
}
```

#### 5. **CodeDiff** (Stores Before/After Code Comparisons)
```typescript
interface ICodeDiff {
  submissionId: ObjectId
  reviewId: ObjectId
  originalCode: string
  suggestedCode: string
  diff: string // Unified diff format
  lineChanges: {
    lineNumber: number
    type: 'added' | 'removed' | 'modified'
    originalContent?: string
    newContent?: string
  }[]
  createdAt: Date
}
```

#### 6. **Achievement**
```typescript
interface IAchievement {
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
  createdAt: Date
}
```

#### 7. **UserAchievement** (Junction Table)
```typescript
interface IUserAchievement {
  userId: ObjectId
  achievementId: ObjectId
  unlockedAt: Date
  progress?: number // Current progress if multi-level achievement
}
```

#### 8. **SubmissionTag**
```typescript
interface ISubmissionTag {
  name: string
  slug: string
  description?: string
  category: 'language' | 'framework' | 'topic' | 'difficulty'
  usageCount: number
  createdAt: Date
}
```

#### 9. **SubmissionUpvote** (Upvoting System)
```typescript
interface ISubmissionUpvote {
  submissionId: ObjectId
  userId: ObjectId
  createdAt: Date
}
```

#### 10. **ReviewUpvote**
```typescript
interface IReviewUpvote {
  reviewId: ObjectId
  userId: ObjectId
  createdAt: Date
}
```

#### 11. **Follow** (User Following System)
```typescript
interface IFollow {
  followerId: ObjectId
  followingId: ObjectId
  createdAt: Date
}
```

#### 12. **Message** (Direct Messaging)
```typescript
interface IMessage {
  senderId: ObjectId
  recipientId: ObjectId
  subject?: string
  content: string
  relatedSubmissionId?: ObjectId
  relatedReviewId?: ObjectId
  read: boolean
  readAt?: Date
  createdAt: Date
}
```

#### 13. **WeeklyLeaderboard** (Pre-computed Leaderboards)
```typescript
interface IWeeklyLeaderboard {
  week: number // Week number of year
  year: number
  category: 'top_reviewers' | 'most_improved' | 'most_active' | 'highest_rated'
  rankings: {
    userId: ObjectId
    rank: number
    score: number
    change: number // Change from previous week
    metadata: Record<string, any> // Category-specific data
  }[]
  computedAt: Date
  periodStart: Date
  periodEnd: Date
}
```

#### 14. **EmployerAccess** (Employer Subscription & Usage Tracking)
```typescript
interface IEmployerAccess {
  employerId: ObjectId
  subscriptionTier: 'basic' | 'professional' | 'enterprise'
  subscriptionStatus: 'active' | 'cancelled' | 'expired' | 'trial'
  searchQuota: number
  searchQuotaUsed: number
  subscriptionStartDate: Date
  subscriptionEndDate?: Date
  paymentMethod?: string
  billingEmail: string
  createdAt: Date
  updatedAt: Date
}
```

#### 15. **DeveloperAnalytics** (Anonymized Performance Data for Employers)
```typescript
interface IDeveloperAnalytics {
  userId: ObjectId
  isPublic: boolean // User opted into employer visibility
  skills: string[]
  reviewQualityScore: number // AI/peer-evaluated
  consistencyScore: number // Based on activity patterns
  problemSolvingScore: number // Based on code improvements
  averageResponseTime: number // Hours to complete reviews
  acceptanceRate: number
  upvoteRatio: number
  languageExpertise: { [language: string]: number }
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
  lastUpdated: Date
  createdAt: Date
}
```

#### 16. **Draft** (Draft Submissions and Reviews)
```typescript
interface IDraft {
  userId: ObjectId
  type: 'submission' | 'review'
  content: {
    // Submission draft fields
    title?: string
    description?: string
    code?: string
    language?: string
    tags?: string[]
    
    // Review draft fields
    submissionId?: ObjectId
    comments?: IReviewComment[]
    overallFeedback?: string
    rating?: number
  }
  lastSavedAt: Date
  createdAt: Date
  updatedAt: Date
}
```

#### 17. **ActivityLog** (User Activity Tracking)
```typescript
interface IActivityLog {
  userId: ObjectId
  action: 'submission_created' | 'review_created' | 'review_accepted' | 'points_earned' | 'achievement_unlocked'
  entityType: 'submission' | 'review' | 'achievement' | 'points'
  entityId: ObjectId
  metadata: Record<string, any>
  createdAt: Date
}
```

#### 18. **Report** (Content Reporting System)
```typescript
interface IReport {
  reporterId: ObjectId
  entityType: 'submission' | 'review' | 'user' | 'message'
  entityId: ObjectId
  reason: 'spam' | 'inappropriate' | 'harassment' | 'plagiarism' | 'other'
  description: string
  status: 'pending' | 'under_review' | 'resolved' | 'dismissed'
  resolvedBy?: ObjectId // Admin ID
  resolvedAt?: Date
  createdAt: Date
}
```

#### 19. **Session** (For Analytics & Security)
```typescript
interface ISession {
  userId: ObjectId
  sessionToken: string
  ipAddress: string
  userAgent: string
  deviceInfo?: {
    type: 'desktop' | 'mobile' | 'tablet'
    os: string
    browser: string
  }
  lastActivity: Date
  expiresAt: Date
  createdAt: Date
}
```

#### 20. **RateLimit** (Rate Limiting Tracking)
```typescript
interface IRateLimit {
  userId?: ObjectId
  ipAddress: string
  endpoint: string
  count: number
  windowStart: Date
  windowEnd: Date
}
```

---

## 🔌 API Endpoints / tRPC Procedures

### Authentication Router (`auth.ts`) ✅ COMPLETE
```typescript
authRouter = {
  // OAuth
  signInWithGithub: publicProcedure ⚠️ (Future)
  signInWithGoogle: publicProcedure ⚠️ (Future)
  
  // Email/Password ✅
  register: publicProcedure ✅
  login: publicProcedure ✅
  refreshToken: publicProcedure ✅
  
  // Password Management ✅
  requestPasswordReset: publicProcedure ✅ (forgotPassword)
  resetPassword: publicProcedure ✅
  changePassword: protectedProcedure ✅
  
  // Email Verification ✅
  requestEmailVerification: protectedProcedure ✅ (sendVerificationEmail)
  verifyEmail: publicProcedure ✅
  
  // Session Management
  getCurrentSession: protectedProcedure ⚠️ (Future)
  revokeSession: protectedProcedure ⚠️ (Future)
}
```

### User Router (`user.ts`) - Extended ✅ (Phase 1 Complete)
```typescript
userRouter = {
  // Profile ✅
  getProfile: publicProcedure ✅ // by userId
  getMyProfile: protectedProcedure ✅
  getUserProfile: publicProcedure ✅ (getUserProfile by userId)
  updateProfile: protectedProcedure ✅
  updatePreferences: protectedProcedure ✅
  
  // Avatar & Additional Features
  updateAvatar: protectedProcedure ⚠️ (Future)
  
  // Stats & Analytics
  getStats: protectedProcedure // Own or other user's stats
  getActivityTimeline: protectedProcedure
  getSkillBreakdown: protectedProcedure
  getAchievements: protectedProcedure
  
  // Social Features
  followUser: protectedProcedure
  unfollowUser: protectedProcedure
  getFollowers: publicProcedure
  getFollowing: publicProcedure
  isFollowing: protectedProcedure
  
  // Search
  searchUsers: publicProcedure // For inviting reviewers, etc.
  
  // Settings
  updateSettings: protectedProcedure
  deleteAccount: protectedProcedure
  
  // Developer Analytics (for employers)
  getDeveloperAnalytics: protectedProcedure // Only if user opted in
}
```

### Submission Router (`submission.ts`) - Extended ✅ (Phase 1 Complete)
```typescript
submissionRouter = {
  // CRUD ✅
  create: protectedProcedure ✅
  getById: publicProcedure ✅
  getByUser: protectedProcedure ✅ (getMySubmissions)
  update: protectedProcedure ✅ // Only by author
  delete: protectedProcedure ✅ // Only by author
  
  // Listing & Filtering ✅
  list: publicProcedure ✅ // With pagination, filters, sorting
  getComparison: publicProcedure ✅
  
  // Additional Features
  search: publicProcedure ⚠️ (Future)
  getTrending: publicProcedure ⚠️ (Future)
  getFeatured: publicProcedure ⚠️ (Future)
  
  // Status Management
  updateStatus: protectedProcedure ⚠️ (Future - can use update)
  archive: protectedProcedure ⚠️ (Future - can use update with status)
  
  // Review Queue ✅
  addToQueue: protectedProcedure ✅
  removeFromQueue: protectedProcedure ✅
  getQueuePosition: protectedProcedure ⚠️ (Future)
  
  // Interactions
  upvote: protectedProcedure
  removeUpvote: protectedProcedure
  getUpvotes: publicProcedure
  
  // Invitations
  inviteReviewers: protectedProcedure
  getInvitations: protectedProcedure
  cancelInvitation: protectedProcedure
  
  // Drafts
  saveDraft: protectedProcedure
  getDraft: protectedProcedure
  deleteDraft: protectedProcedure
  listDrafts: protectedProcedure
  
  // Analytics
  getSubmissionAnalytics: protectedProcedure // Views, engagement, etc.
  
  // GitHub Integration
  importFromGithub: protectedProcedure
  syncWithGithub: protectedProcedure
}
```

### Review Router (`review.ts`) - Extended ✅ (Phase 1 Complete)
```typescript
reviewRouter = {
  // CRUD ✅
  getById: publicProcedure ✅
  getBySubmission: publicProcedure ✅
  getUserReviews: protectedProcedure ✅
  
  // Additional CRUD
  create: protectedProcedure ⚠️ (Future)
  update: protectedProcedure ⚠️ (Future - Only by reviewer, if draft)
  delete: protectedProcedure ⚠️ (Future - Only by reviewer, if draft)
  
  // Review Process
  submitReview: protectedProcedure ⚠️ (Future - Move from draft to submitted)
  saveDraft: protectedProcedure ⚠️ (Future)
  getDraft: protectedProcedure ⚠️ (Future)
  
  // Queue/Marketplace (see reviewQueue router)
  claimReview: protectedProcedure ⚠️ (Moved to reviewQueue router)
  releaseReview: protectedProcedure ⚠️ (Moved to reviewQueue router)
  getAvailableReviews: publicProcedure ⚠️ (Moved to reviewQueue router)
  getMyActiveReviews: protectedProcedure ⚠️ (Moved to reviewQueue router)
  
  // Response Management ✅
  acceptReview: protectedProcedure ✅ // Author accepts review
  rejectReview: protectedProcedure ✅ // Author rejects review
  requestClarification: protectedProcedure ✅
  getReviewResponse: publicProcedure ✅
  
  // Comments
  addComment: protectedProcedure // Line-by-line comments
  updateComment: protectedProcedure
  deleteComment: protectedProcedure
  
  // Interactions
  upvote: protectedProcedure
  removeUpvote: protectedProcedure
  getUpvotes: publicProcedure
  
  // Code Diff
  generateDiff: protectedProcedure
  getDiff: publicProcedure
  acceptChanges: protectedProcedure // Accept specific code changes
  
  // Quality Assessment
  getQualityMetrics: publicProcedure // AI/peer evaluation scores
  rateReviewQuality: protectedProcedure // Peer rating
}
```

### Points Router (`points.ts`) - Extended
```typescript
pointsRouter = {
  // User Points
  getPoints: protectedProcedure // Total points
  getPointsBreakdown: protectedProcedure // By category
  getPointsHistory: protectedProcedure // Transaction history
  
  // Transactions
  getTransactions: protectedProcedure // With pagination
  getTransactionById: protectedProcedure
  
  // Leaderboard Integration
  getRank: protectedProcedure
  getRankingHistory: protectedProcedure
}
```

### Review Queue Router (`reviewQueue.ts`) ✅ COMPLETE
```typescript
reviewQueueRouter = {
  listAvailable: publicProcedure ✅
  claim: protectedProcedure ✅
  release: protectedProcedure ✅
  getMyClaimed: protectedProcedure ✅
  findMatching: protectedProcedure ✅
}
```

### Leaderboard Router (`leaderboard.ts`) - Extended ✅ (Phase 1 Complete)
```typescript
leaderboardRouter = {
  // Category-specific ✅
  getTopReviewers: publicProcedure ✅
  getMostImproved: publicProcedure ✅
  getMostActive: publicProcedure ✅
  getHighestRated: publicProcedure ✅
  
  // Additional Features
  getWeeklyLeaderboard: publicProcedure ⚠️ (Future)
  getMyPosition: protectedProcedure ⚠️ (Future)
  getWeeklyRankings: publicProcedure ⚠️ (Future)
  getAllTimeLeaderboard: publicProcedure ⚠️ (Future)
  
  // Historical
  getLeaderboardHistory: publicProcedure // Previous weeks
  getLeaderboardTrend: publicProcedure // User's trend over time
}
```

### Notification Router (`notification.ts`) - Extended ✅ (Phase 1 Complete)
```typescript
notificationRouter = {
  // CRUD ✅
  list: protectedProcedure ✅ // With pagination (getNotifications)
  getUnreadCount: protectedProcedure ✅
  markAsRead: protectedProcedure ✅
  markAllAsRead: protectedProcedure ✅
  deleteNotification: protectedProcedure ✅
  deleteAllNotifications: protectedProcedure ✅
  
  // Preferences ✅
  getPreferences: protectedProcedure ✅
  updatePreferences: protectedProcedure ✅
  
  // Real-time
  subscribe: protectedProcedure ⚠️ (Future - WebSocket subscription)
}
```

### Achievement Router (`achievement.ts`) - New
```typescript
achievementRouter = {
  // Achievements
  getAllAchievements: publicProcedure
  getAchievementById: publicProcedure
  getUserAchievements: publicProcedure
  checkAchievements: protectedProcedure // Trigger check for user
  
  // Progress
  getAchievementProgress: protectedProcedure
  getUnlockedAchievements: protectedProcedure
  getLockedAchievements: protectedProcedure
}
```

### Review Queue Router (`reviewQueue.ts`) ✅ COMPLETE
```typescript
reviewQueueRouter = {
  // Queue Management ✅
  listAvailable: publicProcedure ✅ // Marketplace
  claim: protectedProcedure ✅
  release: protectedProcedure ✅
  getMyClaimed: protectedProcedure ✅
  findMatching: protectedProcedure ✅ // Find matching reviews based on user skills
  
  // Queue Info
  getQueueStats: publicProcedure ⚠️ (Future)
  getWaitTime: publicProcedure ⚠️ (Future)
  getQueuePosition: protectedProcedure ⚠️ (Future)
}
```

### Message Router (`message.ts`) - New
```typescript
messageRouter = {
  // Messaging
  sendMessage: protectedProcedure
  getConversations: protectedProcedure
  getConversation: protectedProcedure // Thread between two users
  markAsRead: protectedProcedure
  deleteMessage: protectedProcedure
  
  // Notifications
  getUnreadMessagesCount: protectedProcedure
}
```

### Employer Router (`employer.ts`) - New
```typescript
employerRouter = {
  // Subscription
  getSubscription: protectedProcedure
  updateSubscription: protectedProcedure
  cancelSubscription: protectedProcedure
  
  // Developer Search
  searchDevelopers: protectedProcedure // With advanced filters
  getDeveloperProfile: protectedProcedure // Anonymized analytics
  saveSearch: protectedProcedure
  getSavedSearches: protectedProcedure
  
  // Usage Tracking
  getUsageStats: protectedProcedure
  getBillingHistory: protectedProcedure
  
  // Reports
  generateReport: protectedProcedure
  exportData: protectedProcedure
}
```

### Analytics Router (`analytics.ts`) - New
```typescript
analyticsRouter = {
  // Platform Analytics (Admin)
  getPlatformStats: protectedProcedure // Admin only
  getUserGrowth: protectedProcedure
  getEngagementMetrics: protectedProcedure
  
  // User Analytics
  getMyAnalytics: protectedProcedure
  getSubmissionAnalytics: protectedProcedure
  getReviewAnalytics: protectedProcedure
}
```

### Tag Router (`tag.ts`) - New
```typescript
tagRouter = {
  // Tags
  getAllTags: publicProcedure
  getPopularTags: publicProcedure
  getTagSuggestions: publicProcedure // Autocomplete
  createTag: protectedProcedure // Auto-created on submission
}
```

### Report Router (`report.ts`) - New
```typescript
reportRouter = {
  // Reporting
  createReport: protectedProcedure
  getMyReports: protectedProcedure
  getReport: protectedProcedure // Admin/Moderator only
  updateReportStatus: protectedProcedure // Admin/Moderator only
}
```

---

## 🛠️ Services Layer

### Existing Services ✅
1. **submissionService** - Submission business logic (enhanced with ownership validation, CRUD)
2. **reviewService** - Review business logic (enhanced with response handling)
3. **scoringService** - Points calculation
4. **githubService** - GitHub API integration

### Phase 1 Services ✅ COMPLETED

#### 1. **authService.ts** ✅
```typescript
class AuthService {
  // OAuth
  handleGithubCallback(code: string)
  handleGoogleCallback(code: string)
  generateTokens(userId: string)
  
  // Email/Password
  hashPassword(password: string)
  verifyPassword(password: string, hash: string)
  generateResetToken(email: string)
  verifyResetToken(token: string)
  
  // Email Verification
  generateVerificationToken(userId: string)
  verifyEmailToken(token: string)
  sendVerificationEmail(email: string, token: string)
  
  // Session Management
  createSession(userId: string, deviceInfo: DeviceInfo)
  revokeSession(sessionId: string)
  revokeAllSessions(userId: string)
  validateSession(sessionToken: string)
}
```

#### 2. **notificationService.ts** - Extended
```typescript
class NotificationService {
  // Notifications
  createNotification(userId: string, type: NotificationType, data: NotificationData)
  sendBatchNotifications(userIds: string[], notification: NotificationData)
  markAsRead(notificationId: string, userId: string)
  markAllAsRead(userId: string)
  
  // Real-time
  sendRealTimeNotification(userId: string, notification: NotificationData)
  
  // Templates
  getNotificationTemplate(type: NotificationType)
  renderNotificationMessage(template: string, data: Record<string, any>)
  
  // Preferences
  shouldSendNotification(userId: string, type: NotificationType): boolean
  getDeliveryMethod(userId: string, type: NotificationType): 'email' | 'push' | 'in_app'
}
```

#### 3. **leaderboardService.ts**
```typescript
class LeaderboardService {
  // Computation
  computeWeeklyLeaderboard(category: LeaderboardCategory, week: number, year: number)
  computeAllTimeLeaderboard(category: LeaderboardCategory)
  
  // Categories
  computeTopReviewers(period: TimePeriod)
  computeMostImproved(period: TimePeriod)
  computeMostActive(period: TimePeriod)
  computeHighestRated(period: TimePeriod)
  
  // Caching
  getCachedLeaderboard(category: LeaderboardCategory, period: TimePeriod)
  invalidateCache(category: LeaderboardCategory)
  
  // Updates
  updateUserRank(userId: string, category: LeaderboardCategory)
  getRankChange(userId: string, currentRank: number, previousRank: number)
}
```

#### 4. **achievementService.ts**
```typescript
class AchievementService {
  // Checking
  checkAchievements(userId: string)
  checkAchievement(userId: string, achievementId: string)
  
  // Unlocking
  unlockAchievement(userId: string, achievementId: string)
  awardAchievementPoints(userId: string, achievementId: string)
  
  // Progress Tracking
  getAchievementProgress(userId: string, achievementId: string)
  updateProgress(userId: string, achievementId: string, progress: number)
  
  // Evaluation
  evaluateTotalReviewsAchievement(userId: string)
  evaluateStreakAchievement(userId: string)
  evaluateQualityAchievement(userId: string)
  evaluatePointsAchievement(userId: string)
}
```


#### 6. **codeAnalysisService.ts**
```typescript
class CodeAnalysisService {
  // Code Quality
  analyzeCodeQuality(code: string, language: string)
  detectIssues(code: string, language: string)
  suggestImprovements(code: string, language: string)
  
  // Diff Generation
  generateDiff(originalCode: string, modifiedCode: string)
  applyDiff(originalCode: string, diff: string)
  visualizeDiff(diff: string)
  
  // Similarity Detection
  detectSimilarity(code1: string, code2: string)
  detectPlagiarism(submissionId: string)
  
  // Metrics
  calculateComplexity(code: string, language: string)
  calculateReadability(code: string, language: string)
  generateMetrics(code: string, language: string)
}
```

#### 7. **reviewQualityService.ts**
```typescript
class ReviewQualityService {
  // Quality Scoring
  calculateQualityScore(reviewId: string)
  evaluateReviewDepth(review: IReview)
  evaluateReviewUsefulness(reviewId: string)
  
  // AI Evaluation (Future)
  aiEvaluateReview(review: IReview)
  aiSuggestImprovements(review: IReview)
  
  // Peer Evaluation
  aggregatePeerRatings(reviewId: string)
  calculateReviewerReputation(reviewerId: string)
}
```

#### 8. **analyticsService.ts**
```typescript
class AnalyticsService {
  // User Analytics
  generateUserAnalytics(userId: string)
  trackActivity(userId: string, action: ActivityAction, metadata: Record<string, any>)
  
  // Submission Analytics
  generateSubmissionAnalytics(submissionId: string)
  trackView(submissionId: string, userId?: string)
  
  // Platform Analytics
  generatePlatformStats()
  getUserGrowth(startDate: Date, endDate: Date)
  getEngagementMetrics(period: TimePeriod)
  
  // Developer Analytics (for employers)
  generateDeveloperAnalytics(userId: string)
  anonymizeData(userId: string)
}
```

#### 9. **emailService.ts**
```typescript
class EmailService {
  // Sending
  sendEmail(to: string, subject: string, template: string, data: Record<string, any>)
  sendVerificationEmail(email: string, token: string)
  sendPasswordResetEmail(email: string, token: string)
  sendWelcomeEmail(email: string, name: string)
  
  // Templates
  renderTemplate(templateName: string, data: Record<string, any>)
  
  // Batch
  sendBulkEmails(emails: EmailData[])
}
```

#### 10. **fileService.ts**
```typescript
class FileService {
  // Upload
  uploadFile(file: File, userId: string, type: 'avatar' | 'code' | 'attachment')
  uploadToS3(file: File, path: string)
  
  // Code Storage
  storeCode(code: string, userId: string, submissionId: string)
  getCode(submissionId: string)
  
  // Avatar
  uploadAvatar(file: File, userId: string)
  resizeAvatar(file: File, sizes: number[])
  deleteAvatar(userId: string)
  
  // Cleanup
  deleteExpiredFiles()
}
```

#### 11. **searchService.ts**
```typescript
class SearchService {
  // Full-text Search
  searchSubmissions(query: string, filters: SearchFilters)
  searchUsers(query: string, filters: UserSearchFilters)
  searchReviews(query: string, filters: ReviewSearchFilters)
  
  // Indexing
  indexSubmission(submission: ISubmission)
  indexUser(user: IUser)
  removeFromIndex(entityType: string, entityId: string)
  
  // Autocomplete
  autocompleteTags(query: string)
  autocompleteUsers(query: string)
}
```

#### 12. **rateLimitService.ts**
```typescript
class RateLimitService {
  // Rate Limiting
  checkRateLimit(userId: string | null, ipAddress: string, endpoint: string): boolean
  incrementRateLimit(userId: string | null, ipAddress: string, endpoint: string)
  resetRateLimit(userId: string | null, ipAddress: string, endpoint: string)
  
  // Sliding Window
  getRemainingRequests(userId: string | null, ipAddress: string, endpoint: string): number
  getResetTime(userId: string | null, ipAddress: string, endpoint: string): Date
}
```

#### 13. **subscriptionService.ts** (For Employers)
```typescript
class SubscriptionService {
  // Subscription Management
  createSubscription(employerId: string, tier: SubscriptionTier)
  updateSubscription(employerId: string, tier: SubscriptionTier)
  cancelSubscription(employerId: string)
  renewSubscription(employerId: string)
  
  // Quota Management
  checkQuota(employerId: string): boolean
  incrementUsage(employerId: string)
  resetQuota(employerId: string)
  
  // Payment Processing
  processPayment(employerId: string, amount: number)
  handleWebhook(event: PaymentWebhook)
}
```

---

## 🧠 Business Logic & Functionalities

### Points System
```typescript
Points Calculation Rules:
- Submission Created: +10 points
- Review Completed: +25-100 points (based on quality, depth, acceptance)
- Review Accepted by Author: +50 points (reviewer)
- Review Rejected: +10 points (reviewer) - still gets participation
- Upvote Received: +2 points per upvote
- Achievement Unlocked: +50-500 points (based on rarity)
- Weekly Top Ranker: Bonus +200 points
- Code Improvement Accepted: +30 points (author)

Quality-Based Multipliers:
- Detailed Review (500+ words): 1.5x
- Multiple Code Suggestions: 1.3x
- High Acceptance Rate Reviewer: 1.2x
- Fast Response (< 24 hours): 1.1x
```

### Review Quality Scoring
```typescript
Quality Score Components:
1. Depth (40%)
   - Number of comments
   - Line coverage
   - Detail level

2. Usefulness (30%)
   - Acceptance rate
   - Upvotes
   - Author feedback

3. Timeliness (15%)
   - Response time
   - Completion time

4. Code Suggestions (15%)
   - Number of suggestions
   - Quality of suggestions
   - Implementation examples
```

### Leaderboard Categories & Calculations
```typescript
1. Top Reviewers
   Score = (Total Reviews × Quality Score) + (Accepted Reviews × 2) + (Upvotes × 0.5)

2. Most Improved
   Score = (Code Quality Improvement %) + (Accepted Suggestions Count) + (Points Gained This Week)

3. Most Active
   Score = (Submissions Created) + (Reviews Completed) + (Comments Made)

4. Highest Rated
   Score = Average Review Rating × Review Count + (Upvotes / Reviews)
```

### Achievement System
```typescript
Achievement Categories:

1. Review Achievements
   - First Review (1 review)
   - Review Novice (10 reviews)
   - Review Expert (100 reviews)
   - Review Master (500 reviews)
   - Quality Reviewer (Average rating > 4.5)
   - Helpful Reviewer (80%+ acceptance rate)

2. Submission Achievements
   - First Submission (1 submission)
   - Regular Contributor (10 submissions)
   - Code Enthusiast (50 submissions)
   - Improvement Seeker (Accepted 10+ suggestions)

3. Points Achievements
   - Points Novice (100 points)
   - Points Expert (1,000 points)
   - Points Master (10,000 points)
   - Points Legend (50,000 points)

4. Streak Achievements
   - 3-Day Streak
   - Weekly Warrior (7 days)
   - Monthly Champion (30 days)

5. Quality Achievements
   - Perfect Reviewer (5.0 average rating)
   - Improvement Champion (Most improved code)
   - Mentor Badge (Helped 50+ developers)
```

### Review Matching Algorithm
```typescript
Matching Criteria:
1. Skill Match (40%)
   - Required skills in reviewer's profile
   - Language expertise level

2. Availability (20%)
   - Reviewer's current workload
   - Response time history

3. Quality Match (20%)
   - Reviewer's quality score
   - Submission difficulty level

4. Diversity (10%)
   - Avoid same reviewers repeatedly
   - Geographic/timezone diversity

5. Priority (10%)
   - Queue position
   - Submission age
```

### Weekly Reset Logic
```typescript
Weekly Reset (Every Monday 00:00 UTC):
1. Reset weekly points
2. Compute previous week's leaderboards
3. Archive leaderboard data
4. Award weekly top rankers
5. Reset weekly activity counters
6. Generate weekly summary emails
7. Update user rankings
```

---

## 🔐 Authentication & Authorization

### Authentication Methods
1. **OAuth 2.0**
   - GitHub OAuth
   - Google OAuth
   
2. **Email/Password**
   - Registration with email verification
   - Password reset flow
   - Password strength requirements

3. **Session Management**
   - JWT tokens (access + refresh)
   - Session storage in database
   - Device tracking
   - Multi-device support

### Authorization Roles
```typescript
Roles:
- DEVELOPER (default)
- EMPLOYER (paid subscription)
- MODERATOR (content moderation)
- ADMIN (platform administration)

Permissions Matrix:
- DEVELOPER: Full access to own content, read public content
- EMPLOYER: Developer permissions + access to developer analytics
- MODERATOR: All developer permissions + content moderation
- ADMIN: Full platform access
```

### Permission Checks
```typescript
Required Permission Checks:
- Create Submission: Authenticated user
- Edit Submission: Owner only
- Delete Submission: Owner only
- Create Review: Authenticated user
- Edit Review: Owner only (if draft)
- Accept/Reject Review: Submission owner only
- View Analytics: Owner or Employer (if public)
- Moderate Content: Moderator/Admin only
- Access Employer Features: Employer role + active subscription
```

---

## ⚡ Real-time Features

### WebSocket Events

#### Client → Server
```typescript
- subscribe: { channel: 'notifications' | 'messages' | 'reviews' }
- unsubscribe: { channel: string }
- send_message: { recipientId, content }
- typing_indicator: { conversationId, isTyping }
```

#### Server → Client
```typescript
- notification: { type, title, message, link }
- message: { senderId, content, timestamp }
- review_update: { submissionId, reviewId, status }
- points_update: { amount, newTotal, reason }
- achievement_unlocked: { achievementId, name, points }
- leaderboard_update: { category, rank, change }
```

### Real-time Use Cases
1. **Notifications**
   - New review received
   - Review accepted/rejected
   - Points earned
   - Achievement unlocked
   - New message

2. **Live Updates**
   - Submission status changes
   - Review progress
   - Queue position updates
   - Leaderboard rankings

3. **Collaboration**
   - Live code review comments
   - Typing indicators
   - Active reviewers display

---

## 🔄 Background Jobs & Workers

### Scheduled Jobs (Cron)

1. **Daily Jobs**
   ```typescript
   - Compute daily statistics
   - Send daily digest emails
   - Clean up expired sessions
   - Archive old notifications
   - Generate activity reports
   - Check and unlock achievements
   ```

2. **Weekly Jobs**
   ```typescript
   - Compute weekly leaderboards
   - Reset weekly points
   - Award weekly achievements
   - Send weekly summary emails
   - Archive old queue items
   - Generate weekly analytics
   ```

3. **Hourly Jobs**
   ```typescript
   - Update review queue priorities
   - Expire old review invitations
   - Process pending notifications
   - Update cached leaderboards
   - Check for system health
   ```

### Queue Workers

1. **Email Queue**
   ```typescript
   - Send verification emails
   - Send password reset emails
   - Send notification emails
   - Send weekly digests
   - Batch email processing
   ```

2. **Analytics Queue**
   ```typescript
   - Process activity logs
   - Update user analytics
   - Compute quality scores
   - Generate developer analytics
   - Update search indexes
   ```

3. **Code Analysis Queue**
   ```typescript
   - Analyze code quality
   - Generate code metrics
   - Detect plagiarism
   - Generate diffs
   - Index code for search
   ```

### Job Priorities
```typescript
Priority Levels:
- CRITICAL: Authentication, payment processing
- HIGH: Notifications, real-time updates
- MEDIUM: Analytics, leaderboards
- LOW: Email digests, archiving
```

---

## 🔗 Third-party Integrations

### GitHub Integration
```typescript
GitHubService Functions:
- authenticate(code: string)
- getUserRepositories(userId: string)
- getRepositoryFiles(repo: string, path: string)
- importCode(repo: string, filePath: string, userId: string)
- syncRepository(submissionId: string)
- createWebhook(repo: string)
- handleWebhook(event: GitHubWebhookEvent)
- getCommitDiff(repo: string, commitSha: string)
```

### Payment Processing (Stripe/PayPal)
```typescript
PaymentService Functions:
- createSubscription(employerId: string, tier: SubscriptionTier)
- updateSubscription(employerId: string, newTier: SubscriptionTier)
- cancelSubscription(employerId: string)
- processPayment(amount: number, currency: string, metadata: Record<string, any>)
- handleWebhook(event: PaymentWebhook)
- getBillingHistory(employerId: string)
- generateInvoice(employerId: string, period: TimePeriod)
```

### Email Service (SendGrid/AWS SES)
```typescript
EmailService Integration:
- sendTransactionalEmail(to, subject, template, data)
- sendBulkEmail(recipients, template, data)
- trackEmailDelivery(emailId)
- handleBounce(emailId)
- handleUnsubscribe(emailId)
```

### File Storage (AWS S3/Cloudflare R2)
```typescript
FileService Integration:
- uploadFile(file: File, path: string)
- getFileUrl(path: string, expiresIn: number)
- deleteFile(path: string)
- generatePresignedUrl(path: string, expiresIn: number)
- listFiles(prefix: string)
```

### AI Services (Future - OpenAI/Anthropic)
```typescript
AIService Functions (Future Enhancement):
- evaluateReviewQuality(review: IReview)
- suggestCodeImprovements(code: string, language: string)
- detectCodeIssues(code: string, language: string)
- generateReviewSummary(review: IReview)
- matchReviewers(submission: ISubmission)
```

---

## 🚀 Performance & Optimization

### Caching Strategy

1. **Redis Cache Layers**
   ```typescript
   Cache Keys:
   - leaderboard:{category}:{period} → Leaderboard data (TTL: 1 hour)
   - user:{userId}:profile → User profile (TTL: 15 minutes)
   - submission:{id} → Submission data (TTL: 5 minutes)
   - review:{id} → Review data (TTL: 5 minutes)
   - stats:{userId} → User stats (TTL: 10 minutes)
   - achievements:{userId} → User achievements (TTL: 30 minutes)
   ```

2. **Database Indexes**
   ```typescript
   Required Indexes:
   - User: email, githubUsername, role
   - Submission: authorId, status, createdAt, language
   - Review: submissionId, reviewerId, status, createdAt
   - Points: userId, totalPoints, weeklyPoints
   - Notification: userId, read, createdAt
   - Leaderboard: category, week, year, rank
   - ReviewQueue: status, priority, createdAt
   ```

3. **Query Optimization**
   ```typescript
   Strategies:
   - Use aggregation pipelines for complex queries
   - Implement pagination for all list endpoints
   - Use projection to limit returned fields
   - Implement lazy loading for related data
   - Use database views for complex reports
   ```

### Database Optimization
```typescript
1. Connection Pooling
   - Max connections: 20
   - Min connections: 5
   - Connection timeout: 30s

2. Read Replicas
   - Use for read-heavy operations (leaderboards, profiles)
   - Primary for writes

3. Sharding Strategy (Future)
   - Shard by userId for user-related data
   - Shard by submissionId for submission-related data
```

### API Optimization
```typescript
1. Response Compression
   - Gzip/Brotli compression
   - Compress JSON responses > 1KB

2. Batch Operations
   - Batch notifications
   - Batch points updates
   - Batch leaderboard updates

3. Pagination
   - Default: 20 items per page
   - Max: 100 items per page
   - Cursor-based pagination for large datasets
```

---

## 🔒 Security Considerations

### Data Security

1. **Input Validation**
   ```typescript
   - Validate all user inputs with Zod schemas
   - Sanitize HTML/content (prevent XSS)
   - Validate file uploads (type, size, content)
   - Rate limit all endpoints
   - Validate code length and complexity
   ```

2. **Authentication Security**
   ```typescript
   - JWT with short expiration (15 min access, 7 days refresh)
   - Secure password hashing (bcrypt, 12 rounds)
   - CSRF protection
   - Session fixation prevention
   - Multi-factor authentication (future)
   ```

3. **Authorization Security**
   ```typescript
   - Verify ownership before modifications
   - Check permissions on every request
   - Validate user roles
   - Prevent privilege escalation
   ```

4. **Data Privacy**
   ```typescript
   - Encrypt sensitive data (PII)
   - Anonymize developer analytics for employers
   - GDPR compliance (right to deletion, data export)
   - Secure file storage
   - Secure API keys storage
   ```

### API Security

1. **Rate Limiting**
   ```typescript
   Limits:
   - Authentication: 5 requests/minute
   - API calls: 100 requests/minute per user
   - File uploads: 10 requests/minute
   - Search: 30 requests/minute
   - Per IP: 1000 requests/hour
   ```

2. **CORS Configuration**
   ```typescript
   - Whitelist allowed origins
   - Allow credentials only from trusted domains
   - Restrict HTTP methods
   ```

3. **SQL/NoSQL Injection Prevention**
   ```typescript
   - Use parameterized queries (Mongoose handles this)
   - Validate ObjectId format
   - Sanitize user inputs
   ```

4. **XSS Prevention**
   ```typescript
   - Sanitize user-generated content
   - Use Content Security Policy (CSP)
   - Escape HTML in user inputs
   ```

### Monitoring & Logging

1. **Security Logging**
   ```typescript
   Log Events:
   - Failed authentication attempts
   - Permission denied errors
   - Suspicious activity patterns
   - Rate limit violations
   - Data access (for audit)
   ```

2. **Error Handling**
   ```typescript
   - Don't expose internal errors to clients
   - Log errors with context
   - Use error tracking (Sentry)
   - Monitor error rates
   ```

---

## ✅ Data Validation & Error Handling

### Validation Schemas (Zod)

```typescript
// Example Validation Schemas
const submissionSchema = z.object({
  title: z.string().min(5).max(200),
  description: z.string().min(10).max(5000),
  code: z.string().min(10).max(100000),
  language: z.string().min(1).max(50),
  tags: z.array(z.string()).max(10),
  githubUrl: z.string().url().optional(),
})

const reviewSchema = z.object({
  submissionId: z.string().regex(/^[0-9a-fA-F]{24}$/),
  comments: z.array(commentSchema).min(1),
  overallFeedback: z.string().min(50).max(5000),
  rating: z.number().min(1).max(5),
})

const userUpdateSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  bio: z.string().max(500).optional(),
  skills: z.array(z.string()).max(20).optional(),
})
```

### Error Types

```typescript
Custom Error Classes:
- ValidationError (400)
- AuthenticationError (401)
- AuthorizationError (403)
- NotFoundError (404)
- ConflictError (409)
- RateLimitError (429)
- InternalServerError (500)
- ServiceUnavailableError (503)
```

### Error Response Format

```typescript
{
  error: {
    code: string,
    message: string,
    details?: Record<string, any>,
    timestamp: string,
    requestId: string
  }
}
```

---

## 📋 Implementation Priority

### Phase 1: MVP (Core Features) ✅ COMPLETE
1. ✅ Basic Models (User, Submission, Review, Points, Notification)
2. ✅ Extended User Profile (UserProfile model, service, and router procedures)
3. ✅ Complete Authentication System (authService, authRouter, User model enhancements)
4. ✅ Submission CRUD + Queue (create, update, delete, addToQueue, removeFromQueue)
5. ✅ Review Response System (ReviewResponse model, acceptReview, rejectReview, requestClarification)
6. ✅ Points System Implementation (scoringService with awardPoints, getUserPoints, getTransactions)
7. ✅ Enhanced Leaderboard (getTopReviewers, getMostImproved, getMostActive, getHighestRated)
8. ✅ Notification System (Complete CRUD, preferences, getUnreadCount, markAllAsRead, delete operations)
9. ✅ Review Queue System (ReviewQueue model, queueService, reviewQueueRouter)

### Phase 2: Enhanced Features
1. Achievement System
2. ~~Review Queue/Marketplace~~ ✅ (Completed in Phase 1)
3. Code Diff System
4. Advanced Search
5. Developer Analytics
6. Real-time Features (WebSocket)
7. Email Service
8. File Upload Service

### Phase 3: Advanced Features
1. Employer Dashboard & Subscription
2. AI Integration (Code Analysis, Quality Scoring)
3. Advanced Analytics
4. Social Features (Follow, Messaging)
5. Background Jobs & Workers
6. Performance Optimizations (Caching, Indexing)
7. Advanced Security Features

---

## 📝 Notes

- All timestamps should use UTC
- All IDs should be MongoDB ObjectIds (or UUIDs if switching databases)
- Implement soft deletes for important data (add `deletedAt` field)
- Use transactions for critical operations (points, subscriptions)
- Implement idempotency for payment and critical operations
- Add versioning to API endpoints for future compatibility
- Implement audit logs for sensitive operations
- Consider implementing event sourcing for points/leaderboard updates
- Plan for horizontal scaling from the start (stateless services)
- Use environment variables for all configuration
- Implement comprehensive logging and monitoring
- Set up health check endpoints
- Implement graceful shutdown for background jobs
