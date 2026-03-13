
/**
 * Database Seeder Script
 *
 * Populates the database with realistic test data.
 * Usage:
 *   pnpm --filter @workspace/server seed          # seed (skips if data exists)
 *   pnpm --filter @workspace/server seed:fresh     # drop all collections first
 *
 * All seeded users have password: password123
 */

import mongoose from 'mongoose'
import { connectDB, disconnectDB } from '../db/index.js'
import { hashPassword } from '../utils/common/auth.js'
import {
  User,
  UserProfile,
  Submission,
  Review,
  ReviewResponse,
  Points,
  PointTransaction,
  Achievement,
  UserAchievement,
  Notification,
  Message,
  Follow,
  SubmissionTag,
  WeeklyLeaderboard,
  CodeDiff,
  ReviewQueue,
  ReviewUpvote,
  SubmissionUpvote,
} from '../db/models/index.js'

const isFresh = process.argv.includes('--fresh')

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function daysAgo(n: number): Date {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d
}

function hoursAgo(n: number): Date {
  const d = new Date()
  d.setHours(d.getHours() - n)
  return d
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  console.log('🌱 Starting database seeder...')

  await connectDB()

  if (isFresh) {
    console.log('🗑️  --fresh flag detected, dropping all collections...')
    const collections = await mongoose.connection.db!.listCollections().toArray()
    for (const col of collections) {
      await mongoose.connection.db!.dropCollection(col.name)
    }
    console.log(`   Dropped ${collections.length} collections`)
  } else {
    const existingUsers = await User.countDocuments()
    if (existingUsers > 0) {
      console.log(`⚠️  Database already has ${existingUsers} users. Use --fresh to reset.`)
      await disconnectDB()
      return
    }
  }

  // -----------------------------------------------------------------------
  // 1. Users
  // -----------------------------------------------------------------------
  console.log('👤 Seeding users...')
  const passwordHash = await hashPassword('password123')

  const usersData = [
    { name: 'Alice Johnson', email: 'alice@test.com', role: 'developer' as const, githubUsername: 'I-Vishal-Kumar', avatar: 'https://avatars.githubusercontent.com/u/149044653?v=4' },
    { name: 'Bob Smith', email: 'bob@test.com', role: 'developer' as const, githubUsername: 'bobsmith', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=bob' },
    { name: 'Charlie Dev', email: 'charlie@test.com', role: 'developer' as const, githubUsername: 'charliedev', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=charlie' },
    { name: 'Diana Coder', email: 'diana@test.com', role: 'developer' as const, githubUsername: 'dianacodes', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=diana' },
    { name: 'Eve Reviewer', email: 'eve@test.com', role: 'moderator' as const, githubUsername: 'everev', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=eve' },
    { name: 'Frank Admin', email: 'frank@test.com', role: 'admin' as const, githubUsername: 'frankadmin', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=frank' },
  ]

  const users = await User.insertMany(
    usersData.map((u) => ({
      ...u,
      passwordHash,
      emailVerified: true,
      createdAt: daysAgo(30),
    }))
  )
  const [alice, bob, charlie, diana, eve, frank] = users
  console.log(`   Created ${users.length} users`)

  // -----------------------------------------------------------------------
  // 2. User Profiles
  // -----------------------------------------------------------------------
  console.log('📋 Seeding user profiles...')

  const profilesData = [
    {
      userId: alice._id,
      bio: 'Full-stack developer passionate about clean code and TypeScript. I love building scalable web applications and contributing to open source.',
      skills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Docker'],
      expertise: ['Frontend Architecture', 'API Design'],
      location: 'San Francisco, CA',
      website: 'https://alicejohnson.dev',
      githubUrl: 'https://github.com/I-Vishal-Kumar',
      stats: { totalSubmissions: 4, totalReviews: 3, averageReviewRating: 4.3, acceptanceRate: 75, upvotesReceived: 8 },
    },
    {
      userId: bob._id,
      bio: 'Backend engineer who loves Rust and systems programming. Always looking for ways to optimize performance.',
      skills: ['Rust', 'Python', 'Go', 'Kubernetes', 'AWS'],
      expertise: ['Systems Programming', 'Performance Optimization'],
      location: 'Austin, TX',
      githubUrl: 'https://github.com/bobsmith',
      stats: { totalSubmissions: 3, totalReviews: 4, averageReviewRating: 4.5, acceptanceRate: 80, upvotesReceived: 12 },
    },
    {
      userId: charlie._id,
      bio: 'Junior developer learning by doing. Currently focused on JavaScript and React ecosystems.',
      skills: ['JavaScript', 'React', 'CSS', 'HTML', 'Git'],
      expertise: ['Frontend Development'],
      location: 'New York, NY',
      linkedinUrl: 'https://linkedin.com/in/charliedev',
      stats: { totalSubmissions: 2, totalReviews: 2, averageReviewRating: 3.5, acceptanceRate: 50, upvotesReceived: 3 },
    },
    {
      userId: diana._id,
      bio: 'Data engineer and Python enthusiast. I build data pipelines and love code reviews that help me write better Python.',
      skills: ['Python', 'SQL', 'Spark', 'Airflow', 'TypeScript'],
      expertise: ['Data Engineering', 'ETL Pipelines'],
      location: 'Seattle, WA',
      twitterUrl: 'https://twitter.com/dianacodes',
      stats: { totalSubmissions: 2, totalReviews: 3, averageReviewRating: 4.0, acceptanceRate: 66, upvotesReceived: 5 },
    },
    {
      userId: eve._id,
      bio: 'Senior engineer and code review advocate. I believe thorough reviews are the best way to level up a team.',
      skills: ['TypeScript', 'Java', 'Python', 'Code Review', 'Mentoring'],
      expertise: ['Code Quality', 'Best Practices', 'Mentoring'],
      location: 'London, UK',
      website: 'https://everev.io',
      githubUrl: 'https://github.com/everev',
      stats: { totalSubmissions: 1, totalReviews: 5, averageReviewRating: 4.8, acceptanceRate: 90, upvotesReceived: 20 },
    },
    {
      userId: frank._id,
      bio: 'Platform admin and DevOps engineer. Keeping things running smoothly.',
      skills: ['DevOps', 'Terraform', 'AWS', 'Python', 'Bash'],
      expertise: ['Infrastructure', 'CI/CD'],
      location: 'Berlin, Germany',
      stats: { totalSubmissions: 0, totalReviews: 1, averageReviewRating: 4.0, acceptanceRate: 100, upvotesReceived: 2 },
    },
  ]

  await UserProfile.insertMany(profilesData)
  console.log(`   Created ${profilesData.length} profiles`)

  // -----------------------------------------------------------------------
  // 3. Submission Tags
  // -----------------------------------------------------------------------
  console.log('🏷️  Seeding tags...')

  const tagsData = [
    { name: 'TypeScript', slug: 'typescript', category: 'language', description: 'TypeScript language submissions' },
    { name: 'Python', slug: 'python', category: 'language', description: 'Python language submissions' },
    { name: 'JavaScript', slug: 'javascript', category: 'language', description: 'JavaScript language submissions' },
    { name: 'Rust', slug: 'rust', category: 'language', description: 'Rust language submissions' },
    { name: 'React', slug: 'react', category: 'framework', description: 'React framework code' },
    { name: 'Node.js', slug: 'node-js', category: 'framework', description: 'Node.js runtime code' },
    { name: 'Algorithm', slug: 'algorithm', category: 'topic', description: 'Algorithm implementations' },
    { name: 'API Design', slug: 'api-design', category: 'topic', description: 'REST/GraphQL API design' },
    { name: 'Beginner', slug: 'beginner', category: 'difficulty', description: 'Beginner-friendly code' },
    { name: 'Advanced', slug: 'advanced', category: 'difficulty', description: 'Advanced-level code' },
  ]

  const tags = await SubmissionTag.insertMany(tagsData)
  const tagMap = Object.fromEntries(tags.map((t) => [t.name, t._id]))
  console.log(`   Created ${tags.length} tags`)

  // -----------------------------------------------------------------------
  // 4. Submissions
  // -----------------------------------------------------------------------
  console.log('📝 Seeding submissions...')

  const submissionsData = [
    {
      authorId: alice._id,
      title: 'Event Calendar App — React + TypeScript',
      description: 'A full-featured event calendar application built with React and TypeScript. Includes month navigation, event creation/editing with time pickers, search filtering, and localStorage persistence. Uses shadcn/ui components.',
      language: 'typescript',
      tags: [tagMap['TypeScript'], tagMap['React']],
      status: 'reviewed',
      githubUrl: 'https://github.com/I-Vishal-Kumar/Events',
      createdAt: daysAgo(20),
    },
    {
      authorId: alice._id,
      title: 'Social Media Platform — React + Supabase + GraphQL',
      description: 'A social media app with posts, follow/unfollow, user suggestions, and image uploads. Built with React, Supabase for backend/storage, and GraphQL queries. Includes custom hooks for mutations.',
      language: 'typescript',
      tags: [tagMap['TypeScript'], tagMap['React'], tagMap['Advanced']],
      status: 'in_review',
      githubUrl: 'https://github.com/I-Vishal-Kumar/SOCIAL_MEDIA',
      createdAt: daysAgo(10),
    },
    {
      authorId: bob._id,
      title: 'Feedback Form API with Nodemailer',
      description: 'A Next.js API route that receives form submissions as JSON key-value pairs, converts them to HTML, and sends them via email using Nodemailer with Gmail SMTP.',
      language: 'typescript',
      tags: [tagMap['TypeScript'], tagMap['Node.js']],
      status: 'reviewed',
      githubUrl: 'https://github.com/I-Vishal-Kumar/_feedbacks',
      createdAt: daysAgo(18),
    },
    {
      authorId: bob._id,
      title: 'IntelliBooks Studio — AI Agent Framework',
      description: 'A monorepo containing an AI agent framework with DNA blueprints, identity cards, and a registry system. Includes a Next.js UI with chat interface, audio processing, and analytics dashboards.',
      language: 'python',
      tags: [tagMap['Python'], tagMap['Advanced']],
      status: 'reviewed',
      githubUrl: 'https://github.com/I-Vishal-Kumar/intellibooksStudio',
      createdAt: daysAgo(15),
    },
    {
      authorId: charlie._id,
      title: 'Recurring Jobs Scheduler — Next.js',
      description: 'A recurring jobs scheduler built with Next.js. Features a time context provider for managing job scheduling state and a clean UI for creating and managing recurring tasks.',
      language: 'javascript',
      tags: [tagMap['JavaScript'], tagMap['React'], tagMap['Beginner']],
      status: 'reviewed',
      githubUrl: 'https://github.com/I-Vishal-Kumar/RecurringJobs',
      createdAt: daysAgo(12),
    },
    {
      authorId: charlie._id,
      title: 'Prompty Pics — AI Image Generation',
      description: 'An AI-powered image generation app. Users provide text prompts and the app generates images. Built with JavaScript and a clean, responsive UI.',
      language: 'javascript',
      tags: [tagMap['JavaScript'], tagMap['Beginner']],
      status: 'pending',
      githubUrl: 'https://github.com/I-Vishal-Kumar/Prompty-pics',
      createdAt: daysAgo(5),
    },
    {
      authorId: diana._id,
      title: 'Supreme Group — Corporate Website',
      description: 'A corporate website built with TypeScript featuring modern UI components, responsive design, and clean architecture. Uses component-based structure with proper separation of concerns.',
      language: 'typescript',
      tags: [tagMap['TypeScript'], tagMap['React']],
      status: 'in_review',
      githubUrl: 'https://github.com/I-Vishal-Kumar/supreme-group',
      createdAt: daysAgo(8),
    },
    {
      authorId: diana._id,
      title: 'Emilo Assignment — TypeScript App',
      description: 'A TypeScript application demonstrating clean code practices, proper type definitions, and modular architecture. Built as a technical assessment showcasing full-stack development skills.',
      language: 'typescript',
      tags: [tagMap['TypeScript'], tagMap['Node.js'], tagMap['API Design']],
      status: 'pending',
      githubUrl: 'https://github.com/I-Vishal-Kumar/emilo-assignment',
      createdAt: daysAgo(3),
    },
    {
      authorId: eve._id,
      title: 'StudioViz Assessment — Data Visualization',
      description: 'A TypeScript-based data visualization assessment project. Features interactive charts, responsive layouts, and clean component architecture for presenting complex data sets.',
      language: 'typescript',
      tags: [tagMap['TypeScript'], tagMap['React'], tagMap['Advanced']],
      status: 'reviewed',
      githubUrl: 'https://github.com/I-Vishal-Kumar/studioVizAssessment',
      createdAt: daysAgo(22),
    },
    {
      authorId: alice._id,
      title: 'Review Loop Platform — Full-Stack Code Review',
      description: 'A full-stack code review platform built with Next.js and TypeScript. Features real-time collaboration, theme switching, and a clean component-based architecture.',
      language: 'typescript',
      tags: [tagMap['TypeScript'], tagMap['React']],
      status: 'pending',
      githubUrl: 'https://github.com/I-Vishal-Kumar/_review_loop',
      createdAt: daysAgo(2),
    },
  ]

  const submissions = await Submission.insertMany(submissionsData)
  console.log(`   Created ${submissions.length} submissions`)

  // -----------------------------------------------------------------------
  // 5. Reviews
  // -----------------------------------------------------------------------
  console.log('🔍 Seeding reviews...')

  const reviewsData = [
    // Review of Alice's Event Calendar (submission 0) by Bob
    {
      submissionId: submissions[0]!._id,
      reviewerId: bob._id,
      overallFeedback: 'Excellent calendar implementation! The event density indicators and popover pattern are well thought out. The context-based state management keeps things clean. Consider adding keyboard navigation for accessibility.',
      rating: 5,
      status: 'accepted',
      comments: [
        { lineNumber: 19, codeSnippet: 'const getDensity = (date: number) => {', comment: 'Nice density calculation for visual indicators. Consider using a Map or constants for the thresholds to make them configurable.', suggestion: 'const DENSITY_THRESHOLDS = { low: 2, medium: 5 } as const;' },
        { lineNumber: 34, codeSnippet: 'grid-cols-7 grid-row-5', comment: 'Good use of CSS Grid for the calendar layout. The responsive design works well on mobile too.' },
      ],
      createdAt: daysAgo(18),
    },
    // Review of Alice's Event Calendar (submission 0) by Eve
    {
      submissionId: submissions[0]!._id,
      reviewerId: eve._id,
      overallFeedback: 'Very well structured React app. The separation between Calendar, EventForm, and Event components is clean. I\'d suggest adding input validation on the EventForm time fields and unit tests for the date utility functions.',
      rating: 4,
      status: 'submitted',
      comments: [
        { lineNumber: 11, codeSnippet: 'const { activeMonth, activeYear, daysInMonth', comment: 'Destructuring all these from context is fine, but consider creating a custom hook like useCalendarActions() to group related state.' },
      ],
      createdAt: daysAgo(17),
    },
    // Review of Bob's Feedback API (submission 2) by Alice
    {
      submissionId: submissions[2]!._id,
      reviewerId: alice._id,
      overallFeedback: 'Clean API route implementation. The dynamic HTML generation from key-value pairs is clever. However, this has an XSS vulnerability — the values are injected directly into HTML without sanitization.',
      rating: 4,
      status: 'accepted',
      comments: [
        { lineNumber: 10, codeSnippet: 'const htmlContent = Object.entries(body).map(([key, value]) => `<p><strong>${key}:</strong> ${value}</p>`)', comment: 'This is vulnerable to XSS. User-supplied values are rendered directly as HTML. Consider escaping HTML entities.', suggestion: 'const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");\nconst htmlContent = Object.entries(body).map(([key, value]) => `<p><strong>${escapeHtml(key)}:</strong> ${escapeHtml(String(value))}</p>`)' },
        { lineNumber: 28, codeSnippet: 'to: \'vishal2983kumar@gmail.com\'', comment: 'Hardcoded email address — consider moving this to an environment variable like MAIL_TO.' },
      ],
      createdAt: daysAgo(16),
    },
    // Review of Bob's IntelliBooks Studio (submission 3) by Diana
    {
      submissionId: submissions[3]!._id,
      reviewerId: diana._id,
      overallFeedback: 'Impressive agent framework architecture. The DNA blueprint pattern and identity card system are creative abstractions. The monorepo structure is well organized. Would benefit from more documentation on the agent lifecycle.',
      rating: 4,
      status: 'accepted',
      comments: [
        { lineNumber: 1, codeSnippet: 'class AgentBlueprint', comment: 'The blueprint pattern is a good abstraction for defining agent behavior. Consider adding a builder pattern for more ergonomic creation of complex agents.' },
        { lineNumber: 15, codeSnippet: 'agent_registry', comment: 'The registry pattern works well here. Consider adding a health check mechanism so you can monitor registered agents.' },
      ],
      createdAt: daysAgo(13),
    },
    // Review of Bob's IntelliBooks Studio (submission 3) by Eve
    {
      submissionId: submissions[3]!._id,
      reviewerId: eve._id,
      overallFeedback: 'Good monorepo structure with clear separation between the agent framework, auth, and services. A few concerns about error handling in the factory service — agent creation failures should be more graceful.',
      rating: 3,
      status: 'submitted',
      comments: [
        { lineNumber: 8, codeSnippet: 'services/agent-factory/src/main.py', comment: 'The factory pattern is appropriate here, but consider adding retry logic and circuit breakers for agent initialization failures.' },
      ],
      createdAt: daysAgo(12),
    },
    // Review of Charlie's Recurring Jobs (submission 4) by Alice
    {
      submissionId: submissions[4]!._id,
      reviewerId: alice._id,
      overallFeedback: 'Good job scheduler concept. The time context hook provides clean state management. For production use, I\'d recommend persisting jobs to a database rather than just client-side state, and adding TypeScript.',
      rating: 3,
      status: 'accepted',
      comments: [
        { lineNumber: 5, codeSnippet: 'const TimeContext = createContext()', comment: 'Good use of React context for global time state. Consider adding a TypeScript interface for the context value to prevent runtime errors.' },
        { lineNumber: 12, codeSnippet: 'useContext(TimeContext)', comment: 'Create a custom useTimeContext() hook that throws if used outside the provider — saves debugging time.' },
      ],
      createdAt: daysAgo(10),
    },
    // Review of Charlie's Recurring Jobs (submission 4) by Diana
    {
      submissionId: submissions[4]!._id,
      reviewerId: diana._id,
      overallFeedback: 'Nice scheduling UI. Missing error handling for invalid time inputs. Also consider adding tests — the MainTab.test.js exists but could use more coverage for edge cases like overlapping schedules.',
      rating: 3,
      status: 'submitted',
      comments: [
        { lineNumber: 1, codeSnippet: 'app/hooks/timeContext.js', comment: 'Consider converting to TypeScript. With scheduling logic, type safety helps catch bugs with date/time manipulation early.' },
      ],
      createdAt: daysAgo(9),
    },
    // Review of Diana's Supreme Group site (submission 6) by Bob
    {
      submissionId: submissions[6]!._id,
      reviewerId: bob._id,
      overallFeedback: 'Clean corporate website with good component structure. The responsive design is solid. Consider adding lazy loading for images and code splitting for better performance on slower connections.',
      rating: 4,
      status: 'submitted',
      comments: [
        { lineNumber: 5, codeSnippet: 'import React from "react"', comment: 'With modern React (17+), you don\'t need to import React for JSX. Consider removing unused imports to keep the bundle clean.' },
      ],
      createdAt: daysAgo(6),
    },
    // Review of Eve's StudioViz Assessment (submission 8) by Bob
    {
      submissionId: submissions[8]!._id,
      reviewerId: bob._id,
      overallFeedback: 'Excellent data visualization work. The interactive charts are smooth and the responsive layout adapts well. Good TypeScript usage throughout. Consider adding loading states and error boundaries for the chart components.',
      rating: 5,
      status: 'accepted',
      comments: [
        { lineNumber: 10, codeSnippet: 'export default function', comment: 'The component architecture is clean. Consider memoizing expensive chart computations with useMemo to prevent unnecessary re-renders.' },
        { lineNumber: 25, codeSnippet: 'className=', comment: 'Good use of Tailwind utility classes. The responsive breakpoints are well chosen for the dashboard layout.' },
      ],
      createdAt: daysAgo(20),
    },
    // Review of Eve's StudioViz Assessment (submission 8) by Diana
    {
      submissionId: submissions[8]!._id,
      reviewerId: diana._id,
      overallFeedback: 'Great assessment project. The data handling is well typed and the component hierarchy makes sense. Would suggest adding unit tests for the data transformation logic and accessibility attributes to the charts.',
      rating: 5,
      status: 'accepted',
      comments: [
        { lineNumber: 15, codeSnippet: 'interface ChartData', comment: 'Good use of TypeScript interfaces for the chart data. Consider using discriminated unions if you have different chart types with different data shapes.' },
      ],
      createdAt: daysAgo(19),
    },
    // Review of Alice's Social Media app (submission 1) by Eve
    {
      submissionId: submissions[1]!._id,
      reviewerId: eve._id,
      overallFeedback: 'Well-structured social media app with clean hook abstractions. The Supabase + GraphQL combination works well. The follow/unfollow mutation hook is clean. Consider adding optimistic updates for better UX.',
      rating: 4,
      status: 'submitted',
      comments: [
        { lineNumber: 7, codeSnippet: 'const [isFollowing, setIsFollowing] = useState(user.is_following)', comment: 'Good local state for optimistic UI. Consider using React Query\'s optimistic update pattern for better error rollback.' },
        { lineNumber: 22, codeSnippet: 'supabase.from("folowers_list")', comment: 'Typo in table name: "folowers_list" should be "followers_list". If this is already deployed, you\'ll need a migration.' },
      ],
      createdAt: daysAgo(8),
    },
    // Review of Alice's Social Media app (submission 1) by Frank
    {
      submissionId: submissions[1]!._id,
      reviewerId: frank._id,
      overallFeedback: 'Good full-stack social media implementation. The custom hooks pattern keeps components clean. File upload via Supabase storage is well handled. Consider adding image compression before upload.',
      rating: 4,
      status: 'submitted',
      comments: [
        { lineNumber: 30, codeSnippet: 'supabase.storage.from(\'post-image\').upload', comment: 'Good use of Supabase storage. Consider adding file size limits and type validation on the client side before uploading.' },
      ],
      createdAt: daysAgo(7),
    },
  ]

  const reviews = await Review.insertMany(reviewsData)
  console.log(`   Created ${reviews.length} reviews`)

  // -----------------------------------------------------------------------
  // 6. Review Responses
  // -----------------------------------------------------------------------
  console.log('💬 Seeding review responses...')

  const responsesData = [
    // Alice accepts Bob's review of her Event Calendar
    {
      reviewId: reviews[0]!._id,
      submissionId: submissions[0]!._id,
      authorId: alice._id,
      action: 'accepted',
      message: 'Great suggestions! I\'ve extracted the density thresholds into constants and added keyboard navigation. Thanks for the thorough review.',
    },
    // Bob accepts Alice's review of his Feedback API
    {
      reviewId: reviews[2]!._id,
      submissionId: submissions[2]!._id,
      authorId: bob._id,
      action: 'accepted',
      message: 'Good catch on the XSS vulnerability! Added HTML escaping and moved the recipient email to an environment variable.',
    },
    // Bob accepts Diana's review of his IntelliBooks Studio
    {
      reviewId: reviews[3]!._id,
      submissionId: submissions[3]!._id,
      authorId: bob._id,
      action: 'accepted',
      message: 'The builder pattern suggestion is great. Added a fluent API for agent creation and a health check endpoint for the registry.',
    },
    // Charlie accepts Alice's review of Recurring Jobs
    {
      reviewId: reviews[5]!._id,
      submissionId: submissions[4]!._id,
      authorId: charlie._id,
      action: 'accepted',
      message: 'Thanks for the TypeScript and custom hook suggestions! I\'ve created a useTimeContext() hook with proper error handling.',
    },
    // Eve accepts Bob's review of StudioViz Assessment
    {
      reviewId: reviews[8]!._id,
      submissionId: submissions[8]!._id,
      authorId: eve._id,
      action: 'accepted',
      message: 'Added useMemo for chart computations and loading/error states. Good suggestions on performance.',
    },
    // Eve accepts Diana's review of StudioViz Assessment
    {
      reviewId: reviews[9]!._id,
      submissionId: submissions[8]!._id,
      authorId: eve._id,
      action: 'accepted',
      message: 'Added discriminated unions for chart data types and ARIA labels for accessibility. Thanks!',
    },
  ]

  await ReviewResponse.insertMany(responsesData)
  console.log(`   Created ${responsesData.length} review responses`)

  // -----------------------------------------------------------------------
  // 7. Review Queue
  // -----------------------------------------------------------------------
  console.log('📥 Seeding review queue...')

  const reviewQueueData = [
    {
      submissionId: submissions[1]!._id, // Alice's Social Media Platform (in_review)
      priority: 'medium',
      estimatedTimeMinutes: 30,
      pointsReward: 35,
      requiredSkills: ['TypeScript', 'React', 'Supabase'],
      difficulty: 'intermediate',
      status: 'in_progress',
      claimedBy: eve._id,
      claimedAt: daysAgo(8),
      expiresAt: daysAgo(-7), // expires in 7 days
    },
    {
      submissionId: submissions[5]!._id, // Charlie's Prompty Pics (pending)
      priority: 'low',
      estimatedTimeMinutes: 15,
      pointsReward: 15,
      requiredSkills: ['JavaScript'],
      difficulty: 'beginner',
      status: 'open',
      expiresAt: daysAgo(-14),
    },
    {
      submissionId: submissions[6]!._id, // Diana's Supreme Group (in_review)
      priority: 'medium',
      estimatedTimeMinutes: 20,
      pointsReward: 25,
      requiredSkills: ['TypeScript', 'React'],
      difficulty: 'intermediate',
      status: 'in_progress',
      claimedBy: bob._id,
      claimedAt: daysAgo(6),
      expiresAt: daysAgo(-7),
    },
    {
      submissionId: submissions[7]!._id, // Diana's Emilo Assignment (pending)
      priority: 'high',
      estimatedTimeMinutes: 25,
      pointsReward: 35,
      requiredSkills: ['TypeScript', 'Node.js'],
      difficulty: 'intermediate',
      status: 'open',
      expiresAt: daysAgo(-14),
    },
    {
      submissionId: submissions[9]!._id, // Alice's Review Loop (pending)
      priority: 'medium',
      estimatedTimeMinutes: 30,
      pointsReward: 30,
      requiredSkills: ['TypeScript', 'React', 'Next.js'],
      difficulty: 'intermediate',
      status: 'open',
      expiresAt: daysAgo(-14),
    },
  ]

  await ReviewQueue.insertMany(reviewQueueData)
  console.log(`   Created ${reviewQueueData.length} review queue entries`)

  // -----------------------------------------------------------------------
  // 8. Points & Point Transactions
  // -----------------------------------------------------------------------
  console.log('⭐ Seeding points...')

  const pointsData = [
    { userId: alice._id, totalPoints: 185, reviewPoints: 75, submissionPoints: 100, weeklyPoints: 45 },
    { userId: bob._id, totalPoints: 220, reviewPoints: 120, submissionPoints: 75, weeklyPoints: 60 },
    { userId: charlie._id, totalPoints: 70, reviewPoints: 20, submissionPoints: 50, weeklyPoints: 15 },
    { userId: diana._id, totalPoints: 140, reviewPoints: 80, submissionPoints: 50, weeklyPoints: 30 },
    { userId: eve._id, totalPoints: 310, reviewPoints: 250, submissionPoints: 25, weeklyPoints: 80 },
    { userId: frank._id, totalPoints: 45, reviewPoints: 25, submissionPoints: 0, weeklyPoints: 10 },
  ]

  await Points.insertMany(pointsData)

  const transactionsData = [
    { userId: alice._id, amount: 25, type: 'submission', description: 'Submitted: Event Calendar App', createdAt: daysAgo(20) },
    { userId: alice._id, amount: 25, type: 'submission', description: 'Submitted: Social Media Platform', createdAt: daysAgo(10) },
    { userId: alice._id, amount: 25, type: 'review', description: 'Reviewed: Feedback Form API', createdAt: daysAgo(16) },
    { userId: alice._id, amount: 25, type: 'review', description: 'Reviewed: Recurring Jobs Scheduler', createdAt: daysAgo(10) },
    { userId: alice._id, amount: 25, type: 'submission', description: 'Submitted: Review Loop Platform', createdAt: daysAgo(2) },
    { userId: alice._id, amount: 25, type: 'submission', description: 'Submitted: Social Media Platform', createdAt: daysAgo(10) },
    { userId: alice._id, amount: 10, type: 'acceptance', description: 'Review accepted on: Event Calendar App', createdAt: daysAgo(17) },
    { userId: alice._id, amount: 25, type: 'review', description: 'Reviewed: Recurring Jobs Scheduler', createdAt: daysAgo(10) },

    { userId: bob._id, amount: 25, type: 'submission', description: 'Submitted: Feedback Form API', createdAt: daysAgo(18) },
    { userId: bob._id, amount: 25, type: 'submission', description: 'Submitted: IntelliBooks Studio', createdAt: daysAgo(15) },
    { userId: bob._id, amount: 25, type: 'review', description: 'Reviewed: Event Calendar App', createdAt: daysAgo(18) },
    { userId: bob._id, amount: 25, type: 'review', description: 'Reviewed: Supreme Group Website', createdAt: daysAgo(6) },
    { userId: bob._id, amount: 25, type: 'review', description: 'Reviewed: StudioViz Assessment', createdAt: daysAgo(20) },
    { userId: bob._id, amount: 10, type: 'acceptance', description: 'Review accepted on: Feedback Form API', createdAt: daysAgo(15) },
    { userId: bob._id, amount: 10, type: 'acceptance', description: 'Review accepted on: IntelliBooks Studio', createdAt: daysAgo(12) },
    { userId: bob._id, amount: 25, type: 'review', description: 'Reviewed: StudioViz Assessment', createdAt: daysAgo(20) },
    { userId: bob._id, amount: 5, type: 'upvote', description: 'Upvote received on review', createdAt: daysAgo(14) },
    { userId: bob._id, amount: 5, type: 'upvote', description: 'Upvote received on review', createdAt: daysAgo(10) },

    { userId: charlie._id, amount: 25, type: 'submission', description: 'Submitted: Recurring Jobs Scheduler', createdAt: daysAgo(12) },
    { userId: charlie._id, amount: 25, type: 'submission', description: 'Submitted: Prompty Pics', createdAt: daysAgo(5) },
    { userId: charlie._id, amount: 10, type: 'acceptance', description: 'Review accepted on: Recurring Jobs Scheduler', createdAt: daysAgo(9) },

    { userId: diana._id, amount: 25, type: 'submission', description: 'Submitted: Supreme Group Website', createdAt: daysAgo(8) },
    { userId: diana._id, amount: 25, type: 'submission', description: 'Submitted: Emilo Assignment', createdAt: daysAgo(3) },
    { userId: diana._id, amount: 25, type: 'review', description: 'Reviewed: IntelliBooks Studio', createdAt: daysAgo(13) },
    { userId: diana._id, amount: 25, type: 'review', description: 'Reviewed: Recurring Jobs Scheduler', createdAt: daysAgo(9) },
    { userId: diana._id, amount: 25, type: 'review', description: 'Reviewed: StudioViz Assessment', createdAt: daysAgo(19) },
    { userId: diana._id, amount: 10, type: 'acceptance', description: 'Review accepted on: IntelliBooks Studio', createdAt: daysAgo(12) },

    { userId: eve._id, amount: 25, type: 'submission', description: 'Submitted: StudioViz Assessment', createdAt: daysAgo(22) },
    { userId: eve._id, amount: 25, type: 'review', description: 'Reviewed: Event Calendar App', createdAt: daysAgo(17) },
    { userId: eve._id, amount: 25, type: 'review', description: 'Reviewed: IntelliBooks Studio', createdAt: daysAgo(12) },
    { userId: eve._id, amount: 25, type: 'review', description: 'Reviewed: Social Media Platform', createdAt: daysAgo(8) },
    { userId: eve._id, amount: 10, type: 'acceptance', description: 'Review accepted on: StudioViz Assessment (Bob)', createdAt: daysAgo(19) },
    { userId: eve._id, amount: 10, type: 'acceptance', description: 'Review accepted on: StudioViz Assessment (Diana)', createdAt: daysAgo(18) },
    { userId: eve._id, amount: 5, type: 'upvote', description: 'Upvote received on review', createdAt: daysAgo(16) },
    { userId: eve._id, amount: 5, type: 'upvote', description: 'Upvote received on review', createdAt: daysAgo(11) },
    { userId: eve._id, amount: 5, type: 'upvote', description: 'Upvote received on review', createdAt: daysAgo(7) },

    { userId: frank._id, amount: 25, type: 'review', description: 'Reviewed: Social Media Platform', createdAt: daysAgo(7) },
    { userId: frank._id, amount: 5, type: 'upvote', description: 'Upvote received on review', createdAt: daysAgo(5) },
  ]

  await PointTransaction.insertMany(transactionsData)
  console.log(`   Created ${pointsData.length} point records, ${transactionsData.length} transactions`)

  // -----------------------------------------------------------------------
  // 9. Achievements & User Achievements
  // -----------------------------------------------------------------------
  console.log('🏆 Seeding achievements...')

  const achievementsData = [
    { name: 'First Submission', description: 'Submit your first code for review', icon: '🚀', category: 'submissions', requirements: { type: 'total_submissions', threshold: 1 }, rarity: 'common', pointsReward: 10 },
    { name: 'Prolific Submitter', description: 'Submit 5 code snippets for review', icon: '📝', category: 'submissions', requirements: { type: 'total_submissions', threshold: 5 }, rarity: 'rare', pointsReward: 25 },
    { name: 'First Review', description: 'Complete your first code review', icon: '👀', category: 'reviews', requirements: { type: 'total_reviews', threshold: 1 }, rarity: 'common', pointsReward: 10 },
    { name: 'Review Veteran', description: 'Complete 5 code reviews', icon: '🎯', category: 'reviews', requirements: { type: 'total_reviews', threshold: 5 }, rarity: 'rare', pointsReward: 25 },
    { name: 'Review Master', description: 'Complete 10 code reviews', icon: '👑', category: 'reviews', requirements: { type: 'total_reviews', threshold: 10 }, rarity: 'epic', pointsReward: 50 },
    { name: 'Century Club', description: 'Earn 100 points', icon: '💯', category: 'points', requirements: { type: 'points', threshold: 100 }, rarity: 'common', pointsReward: 10 },
    { name: 'Point Powerhouse', description: 'Earn 250 points', icon: '⚡', category: 'points', requirements: { type: 'points', threshold: 250 }, rarity: 'rare', pointsReward: 25 },
    { name: 'Quality Reviewer', description: 'Maintain an average review rating of 4.5+', icon: '⭐', category: 'quality', requirements: { type: 'rating', threshold: 4.5 }, rarity: 'epic', pointsReward: 50 },
    { name: 'Streak Starter', description: 'Review code 3 days in a row', icon: '🔥', category: 'streak', requirements: { type: 'streak', threshold: 3 }, rarity: 'common', pointsReward: 15 },
    { name: 'Acceptance Pro', description: 'Achieve a 75%+ review acceptance rate', icon: '✅', category: 'quality', requirements: { type: 'acceptance_rate', threshold: 75 }, rarity: 'rare', pointsReward: 30 },
  ]

  const achievements = await Achievement.insertMany(achievementsData)
  const achMap = Object.fromEntries(achievements.map((a) => [a.name, a._id]))

  const userAchievementsData = [
    // Alice: First Submission, First Review, Century Club
    { userId: alice._id, achievementId: achMap['First Submission'], unlockedAt: daysAgo(20), progress: 100 },
    { userId: alice._id, achievementId: achMap['First Review'], unlockedAt: daysAgo(16), progress: 100 },
    { userId: alice._id, achievementId: achMap['Century Club'], unlockedAt: daysAgo(10), progress: 100 },

    // Bob: First Submission, First Review, Century Club, Point Powerhouse, Review Veteran (has 4 reviews, close)
    { userId: bob._id, achievementId: achMap['First Submission'], unlockedAt: daysAgo(18), progress: 100 },
    { userId: bob._id, achievementId: achMap['First Review'], unlockedAt: daysAgo(18), progress: 100 },
    { userId: bob._id, achievementId: achMap['Century Club'], unlockedAt: daysAgo(14), progress: 100 },

    // Charlie: First Submission
    { userId: charlie._id, achievementId: achMap['First Submission'], unlockedAt: daysAgo(12), progress: 100 },

    // Diana: First Submission, First Review, Century Club
    { userId: diana._id, achievementId: achMap['First Submission'], unlockedAt: daysAgo(8), progress: 100 },
    { userId: diana._id, achievementId: achMap['First Review'], unlockedAt: daysAgo(13), progress: 100 },
    { userId: diana._id, achievementId: achMap['Century Club'], unlockedAt: daysAgo(6), progress: 100 },

    // Eve: First Submission, First Review, Review Veteran, Century Club, Point Powerhouse, Quality Reviewer
    { userId: eve._id, achievementId: achMap['First Submission'], unlockedAt: daysAgo(22), progress: 100 },
    { userId: eve._id, achievementId: achMap['First Review'], unlockedAt: daysAgo(17), progress: 100 },
    { userId: eve._id, achievementId: achMap['Review Veteran'], unlockedAt: daysAgo(8), progress: 100 },
    { userId: eve._id, achievementId: achMap['Century Club'], unlockedAt: daysAgo(15), progress: 100 },
    { userId: eve._id, achievementId: achMap['Point Powerhouse'], unlockedAt: daysAgo(6), progress: 100 },
    { userId: eve._id, achievementId: achMap['Quality Reviewer'], unlockedAt: daysAgo(5), progress: 100 },
    { userId: eve._id, achievementId: achMap['Acceptance Pro'], unlockedAt: daysAgo(4), progress: 100 },

    // Frank: First Review
    { userId: frank._id, achievementId: achMap['First Review'], unlockedAt: daysAgo(7), progress: 100 },
  ]

  await UserAchievement.insertMany(userAchievementsData)
  console.log(`   Created ${achievements.length} achievements, ${userAchievementsData.length} unlocked`)

  // -----------------------------------------------------------------------
  // 10. Code Diffs (for reviewed submissions)
  // -----------------------------------------------------------------------
  console.log('📊 Seeding code diffs...')

  const codeDiffsData = [
    {
      submissionId: submissions[0]!._id,
      reviewId: reviews[0]!._id,
      originalCode: 'const getDensity = (date: number) => {\n    const totalEvents = currMonthEvents[date] || [];\n    if (totalEvents.length <= 2) return \'low\';\n    else if (totalEvents.length > 2 && totalEvents.length <= 5) return \'medium\';\n    else return \'high\';\n}',
      suggestedCode: 'const DENSITY_THRESHOLDS = { low: 2, medium: 5 } as const;\n\nconst getDensity = (date: number) => {\n    const count = (currMonthEvents[date] || []).length;\n    if (count <= DENSITY_THRESHOLDS.low) return \'low\';\n    if (count <= DENSITY_THRESHOLDS.medium) return \'medium\';\n    return \'high\';\n}',
      diff: '- const getDensity = (date: number) => {\n-     const totalEvents = currMonthEvents[date] || [];\n-     if (totalEvents.length <= 2) return \'low\';\n+ const DENSITY_THRESHOLDS = { low: 2, medium: 5 } as const;\n+ const getDensity = (date: number) => {\n+     const count = (currMonthEvents[date] || []).length;\n+     if (count <= DENSITY_THRESHOLDS.low) return \'low\';',
      lineChanges: [
        { lineNumber: 19, type: 'modified', originalContent: 'const getDensity = (date: number) => {', newContent: 'const DENSITY_THRESHOLDS = { low: 2, medium: 5 } as const;\nconst getDensity = (date: number) => {' },
      ],
    },
    {
      submissionId: submissions[2]!._id,
      reviewId: reviews[2]!._id,
      originalCode: 'const htmlContent = Object.entries(body)\n    .map(([key, value]) => `<p><strong>${key}:</strong> ${value}</p>`)\n    .join(\'\');',
      suggestedCode: 'const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");\nconst htmlContent = Object.entries(body)\n    .map(([key, value]) => `<p><strong>${escapeHtml(key)}:</strong> ${escapeHtml(String(value))}</p>`)\n    .join(\'\');',
      diff: '+ const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");\n  const htmlContent = Object.entries(body)\n-     .map(([key, value]) => `<p><strong>${key}:</strong> ${value}</p>`)\n+     .map(([key, value]) => `<p><strong>${escapeHtml(key)}:</strong> ${escapeHtml(String(value))}</p>`)',
      lineChanges: [
        { lineNumber: 10, type: 'added', newContent: 'const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");' },
        { lineNumber: 11, type: 'modified', originalContent: '.map(([key, value]) => `<p><strong>${key}:</strong> ${value}</p>`)', newContent: '.map(([key, value]) => `<p><strong>${escapeHtml(key)}:</strong> ${escapeHtml(String(value))}</p>`)' },
      ],
    },
  ]

  await CodeDiff.insertMany(codeDiffsData)
  console.log(`   Created ${codeDiffsData.length} code diffs`)

  // -----------------------------------------------------------------------
  // 11. Upvotes
  // -----------------------------------------------------------------------
  console.log('👍 Seeding upvotes...')

  const reviewUpvotesData = [
    { reviewId: reviews[0]!._id, userId: alice._id },
    { reviewId: reviews[0]!._id, userId: diana._id },
    { reviewId: reviews[0]!._id, userId: eve._id },
    { reviewId: reviews[2]!._id, userId: bob._id },
    { reviewId: reviews[2]!._id, userId: charlie._id },
    { reviewId: reviews[8]!._id, userId: alice._id },
    { reviewId: reviews[8]!._id, userId: eve._id },
    { reviewId: reviews[9]!._id, userId: alice._id },
    { reviewId: reviews[3]!._id, userId: bob._id },
    { reviewId: reviews[10]!._id, userId: alice._id },
    { reviewId: reviews[10]!._id, userId: charlie._id },
  ]

  const submissionUpvotesData = [
    { submissionId: submissions[0]!._id, userId: bob._id },
    { submissionId: submissions[0]!._id, userId: eve._id },
    { submissionId: submissions[0]!._id, userId: diana._id },
    { submissionId: submissions[2]!._id, userId: alice._id },
    { submissionId: submissions[2]!._id, userId: eve._id },
    { submissionId: submissions[3]!._id, userId: alice._id },
    { submissionId: submissions[3]!._id, userId: diana._id },
    { submissionId: submissions[4]!._id, userId: alice._id },
    { submissionId: submissions[8]!._id, userId: bob._id },
    { submissionId: submissions[8]!._id, userId: alice._id },
    { submissionId: submissions[8]!._id, userId: diana._id },
  ]

  await ReviewUpvote.insertMany(reviewUpvotesData)
  await SubmissionUpvote.insertMany(submissionUpvotesData)
  console.log(`   Created ${reviewUpvotesData.length} review upvotes, ${submissionUpvotesData.length} submission upvotes`)

  // -----------------------------------------------------------------------
  // 12. Notifications
  // -----------------------------------------------------------------------
  console.log('🔔 Seeding notifications...')

  const notificationsData = [
    { userId: alice._id, type: 'review', title: 'New Review', message: 'Bob reviewed your submission "Event Calendar App"', link: `/reviews/${reviews[0]!._id}`, read: true, createdAt: daysAgo(18) },
    { userId: alice._id, type: 'review', title: 'New Review', message: 'Eve reviewed your submission "Event Calendar App"', link: `/reviews/${reviews[1]!._id}`, read: true, createdAt: daysAgo(17) },
    { userId: alice._id, type: 'review', title: 'New Review', message: 'Eve reviewed your submission "Social Media Platform"', link: `/reviews/${reviews[10]!._id}`, read: false, createdAt: daysAgo(8) },
    { userId: alice._id, type: 'points', title: 'Points Earned', message: 'You earned 10 points for your review being accepted', read: false, createdAt: daysAgo(7) },

    { userId: bob._id, type: 'review', title: 'New Review', message: 'Alice reviewed your submission "Feedback Form API"', link: `/reviews/${reviews[2]!._id}`, read: true, createdAt: daysAgo(16) },
    { userId: bob._id, type: 'review', title: 'New Review', message: 'Diana reviewed your submission "IntelliBooks Studio"', link: `/reviews/${reviews[3]!._id}`, read: true, createdAt: daysAgo(13) },
    { userId: bob._id, type: 'points', title: 'Points Milestone', message: 'You\'ve reached 200 points! Keep up the great work.', read: false, createdAt: daysAgo(5) },

    { userId: charlie._id, type: 'review', title: 'New Review', message: 'Alice reviewed your submission "Recurring Jobs Scheduler"', link: `/reviews/${reviews[5]!._id}`, read: true, createdAt: daysAgo(10) },
    { userId: charlie._id, type: 'review', title: 'New Review', message: 'Diana reviewed your submission "Recurring Jobs Scheduler"', link: `/reviews/${reviews[6]!._id}`, read: false, createdAt: daysAgo(9) },

    { userId: diana._id, type: 'review', title: 'New Review', message: 'Bob reviewed your submission "Supreme Group Website"', link: `/reviews/${reviews[7]!._id}`, read: false, createdAt: daysAgo(6) },

    { userId: eve._id, type: 'review', title: 'New Review', message: 'Bob reviewed your submission "StudioViz Assessment"', link: `/reviews/${reviews[8]!._id}`, read: true, createdAt: daysAgo(20) },
    { userId: eve._id, type: 'review', title: 'New Review', message: 'Diana reviewed your submission "StudioViz Assessment"', link: `/reviews/${reviews[9]!._id}`, read: true, createdAt: daysAgo(19) },
    { userId: eve._id, type: 'leaderboard', title: 'Leaderboard Update', message: 'You\'re now #1 on the Top Reviewers leaderboard!', read: false, createdAt: daysAgo(3) },
    { userId: eve._id, type: 'points', title: 'Achievement Unlocked', message: 'You\'ve unlocked "Quality Reviewer" achievement!', read: false, createdAt: daysAgo(5) },
  ]

  await Notification.insertMany(notificationsData)
  console.log(`   Created ${notificationsData.length} notifications`)

  // -----------------------------------------------------------------------
  // 13. Messages
  // -----------------------------------------------------------------------
  console.log('✉️  Seeding messages...')

  const messagesData = [
    { senderId: bob._id, recipientId: alice._id, subject: 'Great calendar app!', content: 'Hey Alice, I really enjoyed reviewing your Event Calendar app. The context-based state management and the density indicators are clever. Would you be open to collaborating on adding drag-and-drop event rescheduling?', relatedSubmissionId: submissions[0]!._id, read: true, readAt: daysAgo(16), createdAt: daysAgo(17) },
    { senderId: alice._id, recipientId: bob._id, subject: 'Re: Great calendar app!', content: 'Thanks Bob! That sounds like a great idea. Drag-and-drop would really improve the UX. I\'ve been looking at dnd-kit for React — it plays well with the existing grid layout. Let me prototype it and share with you.', read: true, readAt: daysAgo(15), createdAt: daysAgo(16) },
    { senderId: eve._id, recipientId: charlie._id, subject: 'Tips for improving your code', content: 'Hi Charlie, I noticed you\'re new to the platform. Welcome! I have some tips for getting better reviews: 1) Add TypeScript types, 2) Include unit tests, 3) Add error handling for edge cases. Happy to help review your next submission!', read: true, readAt: daysAgo(10), createdAt: daysAgo(11) },
    { senderId: charlie._id, recipientId: eve._id, subject: 'Re: Tips for improving your code', content: 'Thanks Eve! Really appreciate the guidance. I\'m going to convert my RecurringJobs scheduler to TypeScript and add proper error handling. Would you mind taking a look at my next submission?', read: true, readAt: daysAgo(9), createdAt: daysAgo(10) },
    { senderId: diana._id, recipientId: bob._id, subject: 'Agent framework architecture', content: 'Hey Bob, your IntelliBooks Studio agent framework is really impressive. The DNA blueprint pattern is creative. I\'m working on a similar orchestration layer — any tips on handling agent lifecycle and cleanup?', relatedSubmissionId: submissions[3]!._id, read: false, createdAt: daysAgo(4) },
    { senderId: eve._id, recipientId: alice._id, subject: 'Moderator note', content: 'Hi Alice, just a heads up — your Social Media Platform submission has been in review for a while. I\'m finishing up my review today. The Supabase integration looks solid!', relatedSubmissionId: submissions[1]!._id, read: false, createdAt: daysAgo(2) },
  ]

  await Message.insertMany(messagesData)
  console.log(`   Created ${messagesData.length} messages`)

  // -----------------------------------------------------------------------
  // 14. Follows
  // -----------------------------------------------------------------------
  console.log('👥 Seeding follows...')

  const followsData = [
    { followerId: alice._id, followingId: bob._id },
    { followerId: alice._id, followingId: eve._id },
    { followerId: bob._id, followingId: alice._id },
    { followerId: bob._id, followingId: diana._id },
    { followerId: charlie._id, followingId: alice._id },
    { followerId: charlie._id, followingId: eve._id },
    { followerId: charlie._id, followingId: bob._id },
    { followerId: diana._id, followingId: bob._id },
    { followerId: diana._id, followingId: eve._id },
    { followerId: eve._id, followingId: alice._id },
    { followerId: eve._id, followingId: bob._id },
    { followerId: eve._id, followingId: diana._id },
    { followerId: frank._id, followingId: eve._id },
  ]

  await Follow.insertMany(followsData)
  console.log(`   Created ${followsData.length} follow relationships`)

  // -----------------------------------------------------------------------
  // 15. Weekly Leaderboard
  // -----------------------------------------------------------------------
  console.log('🏅 Seeding leaderboard...')

  const now = new Date()
  const currentWeek = Math.ceil(
    ((now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) / 86400000 + new Date(now.getFullYear(), 0, 1).getDay() + 1) / 7
  )
  const periodStart = new Date(now)
  periodStart.setDate(now.getDate() - now.getDay())
  periodStart.setHours(0, 0, 0, 0)
  const periodEnd = new Date(periodStart)
  periodEnd.setDate(periodStart.getDate() + 7)

  const leaderboardData = [
    {
      week: currentWeek,
      year: now.getFullYear(),
      category: 'top_reviewers',
      periodStart,
      periodEnd,
      rankings: [
        { userId: eve._id, rank: 1, score: 80, change: 0 },
        { userId: bob._id, rank: 2, score: 60, change: 1 },
        { userId: diana._id, rank: 3, score: 30, change: -1 },
        { userId: alice._id, rank: 4, score: 45, change: 2 },
        { userId: frank._id, rank: 5, score: 10, change: 0 },
        { userId: charlie._id, rank: 6, score: 15, change: 0 },
      ],
    },
    {
      week: currentWeek,
      year: now.getFullYear(),
      category: 'most_active',
      periodStart,
      periodEnd,
      rankings: [
        { userId: eve._id, rank: 1, score: 95, change: 0 },
        { userId: bob._id, rank: 2, score: 85, change: 0 },
        { userId: alice._id, rank: 3, score: 70, change: 1 },
        { userId: diana._id, rank: 4, score: 55, change: -1 },
        { userId: charlie._id, rank: 5, score: 30, change: 2 },
        { userId: frank._id, rank: 6, score: 15, change: -1 },
      ],
    },
    {
      week: currentWeek,
      year: now.getFullYear(),
      category: 'highest_rated',
      periodStart,
      periodEnd,
      rankings: [
        { userId: bob._id, rank: 1, score: 4.5, change: 0 },
        { userId: eve._id, rank: 2, score: 4.8, change: 0 },
        { userId: alice._id, rank: 3, score: 4.3, change: 1 },
        { userId: diana._id, rank: 4, score: 4.0, change: 0 },
        { userId: frank._id, rank: 5, score: 4.0, change: 0 },
        { userId: charlie._id, rank: 6, score: 3.5, change: 0 },
      ],
    },
  ]

  await WeeklyLeaderboard.insertMany(leaderboardData)
  console.log(`   Created ${leaderboardData.length} leaderboard entries`)

  // -----------------------------------------------------------------------
  // Summary
  // -----------------------------------------------------------------------
  console.log('\n✅ Database seeded successfully!\n')
  console.log('📊 Summary:')
  console.log(`   Users:            ${users.length}`)
  console.log(`   Profiles:         ${profilesData.length}`)
  console.log(`   Tags:             ${tags.length}`)
  console.log(`   Submissions:      ${submissions.length}`)
  console.log(`   Reviews:          ${reviews.length}`)
  console.log(`   Review Responses: ${responsesData.length}`)
  console.log(`   Review Queue:     ${reviewQueueData.length}`)
  console.log(`   Points Records:   ${pointsData.length}`)
  console.log(`   Transactions:     ${transactionsData.length}`)
  console.log(`   Achievements:     ${achievements.length}`)
  console.log(`   User Achievements:${userAchievementsData.length}`)
  console.log(`   Code Diffs:       ${codeDiffsData.length}`)
  console.log(`   Upvotes:          ${reviewUpvotesData.length + submissionUpvotesData.length}`)
  console.log(`   Notifications:    ${notificationsData.length}`)
  console.log(`   Messages:         ${messagesData.length}`)
  console.log(`   Follows:          ${followsData.length}`)
  console.log(`   Leaderboards:     ${leaderboardData.length}`)
  console.log('\n🔑 Login credentials:')
  console.log('   alice@test.com    / password123  (developer)')
  console.log('   bob@test.com      / password123  (developer)')
  console.log('   charlie@test.com  / password123  (developer)')
  console.log('   diana@test.com    / password123  (developer)')
  console.log('   eve@test.com      / password123  (moderator)')
  console.log('   frank@test.com    / password123  (admin)')

  await disconnectDB()
}

main().catch((err) => {
  console.error('❌ Seed failed:', err)
  process.exit(1)
})
