/**
 * Server package exports
 * This package contains all tRPC server-side code
 * that can be used by Next.js or extracted to a standalone Node.js server
 */

export { appRouter, type AppRouter, test } from "./trpc/router.js"
export { createTRPCContext, type Context, type CreateContextOptions, type AuthSession } from "./trpc/context.js"
export { router, publicProcedure, protectedProcedure } from "./trpc/procedures.js"

// Re-export tRPC adapter so consumers use the same @trpc/server instance
export { fetchRequestHandler } from "@trpc/server/adapters/fetch"

// Database
// export * from "./db/index.js"
export * from "./db/index.js"
export * from "./db/models/index.js"

// Types (for client use)
export * from "./types/index.js"

// Utilities
export * from "./utils/converters.js"
export * from "./utils/common/index.js"

// Services
export * from "./services/index.js"

// WebSocket
export { wsManager, WebSocketManager } from "./websocket/server.js"
export { WebSocketHandlers } from "./websocket/handlers.js"

// Jobs
export * from "./jobs/index.js"

