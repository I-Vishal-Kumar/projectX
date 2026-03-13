import { TRPCError } from "@trpc/server"
import { z } from "zod"
import { type CreateContextOptions } from "./context.js"
import { initTRPC } from "@trpc/server"

/**
 * Initialize tRPC
 */
// @ts-nocheck TS2742 - tRPC v11 declaration emit issue (IDE only, build works)
export const t = initTRPC.context<CreateContextOptions>().create({
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError:
          error.cause instanceof z.ZodError
            ? error.cause.flatten()
            : null,
      },
    }
  },
})

/**
 * Base router and procedure helpers
 */
// @ts-ignore TS2742 - tRPC v11 declaration emit issue
export const router = t.router
// @ts-ignore TS2742 - tRPC v11 declaration emit issue
export const createCallerFactory = t.createCallerFactory
// @ts-ignore TS2742 - tRPC v11 declaration emit issue
export const publicProcedure = t.procedure

/**
 * Protected procedure - requires authentication
 */
// @ts-ignore TS2742 - tRPC v11 declaration emit issue (IDE only, build works)
export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.session?.user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "You must be logged in to access this resource",
    })
  }

  return next({
    ctx: {
      ...ctx,
      // Type-safe session is now available
      session: { ...ctx.session, user: ctx.session.user },
    },
  })
})

