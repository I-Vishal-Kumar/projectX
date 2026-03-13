import { z } from "zod"
import { publicProcedure, router } from "../trpc/procedures.js"

/**
 * Example router to demonstrate tRPC setup
 * This can be removed once you start building actual routers
 */
export const exampleRouter: ReturnType<typeof router> = router({
  hello: publicProcedure
    .input(
      z.object({
        name: z.string().optional(),
      })
    )
    .query(({ input }) => {
      return {
        greeting: `Hello ${input.name ?? "World"}!`,
        timestamp: new Date().toISOString(),
      }
    }),

  // Example protected procedure (uncomment when auth is set up)
  // protectedHello: protectedProcedure
  //   .input(z.object({ message: z.string() }))
  //   .query(({ ctx, input }) => {
  //     return {
  //       message: input.message,
  //       user: ctx.session.user,
  //     }
  //   }),
})

