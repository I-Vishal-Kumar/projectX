/**
 * Creates context for tRPC procedures
 * This will be used in all tRPC procedures to access:
 * - Authentication session
 * - Database connection
 * - Other server-side resources
 *
 * The auth function is passed from the calling application (Next.js)
 * to keep the server package framework-agnostic
 */
import { connectDB } from '../db/index.js'

export type AuthSession = {
  user: {
    id: string
    email: string
    name?: string
  }
} | null

export type CreateContextOptions = {
  session: AuthSession
}

export async function createTRPCContext(opts: CreateContextOptions) {
  await connectDB()
  return {
    session: opts.session,
  }
}

export type Context = Awaited<ReturnType<typeof createTRPCContext>>

