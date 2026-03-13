import { t, createCallerFactory } from "./procedures.js"
import { authRouter } from "../routers/auth.js"
import { submissionRouter } from "../routers/submission.js"
import { reviewRouter } from "../routers/review.js"
import { reviewQueueRouter } from "../routers/reviewQueue.js"
import { userRouter } from "../routers/user.js"
import { pointsRouter } from "../routers/points.js"
import { leaderboardRouter } from "../routers/leaderboard.js"
import { notificationRouter } from "../routers/notification.js"
import { achievementRouter } from "../routers/achievement.js"
import { searchRouter } from "../routers/search.js"
import { messageRouter } from "../routers/message.js"
import { reportRouter } from "../routers/report.js"
import { tagRouter } from "../routers/tag.js"
import { githubRouter } from "../routers/github.js"

/**
 * Main tRPC router
 * Combines all feature routers
 */
const appRouterDef = t.router({
  auth: authRouter,
  submission: submissionRouter,
  review: reviewRouter,
  reviewQueue: reviewQueueRouter,
  user: userRouter,
  points: pointsRouter,
  leaderboard: leaderboardRouter,
  notification: notificationRouter,
  achievement: achievementRouter,
  search: searchRouter,
  message: messageRouter,
  report: reportRouter,
  tag: tagRouter,
  github: githubRouter,
})

export type AppRouter = typeof appRouterDef

// Cast for createCaller; preserves full AppRouter type for client
export const appRouter = appRouterDef

/**
 * Create a server-side caller for the router
 */
export const createCaller = createCallerFactory(appRouterDef)

export const test = async () => {
  console.log("hello there")
}