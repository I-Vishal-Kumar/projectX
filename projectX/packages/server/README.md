# @workspace/server

Server-side tRPC code package. This package contains:
- tRPC routers and procedures
- Server-side business logic
- Database models (when added)
- Services

This package is framework-agnostic and can be used by:
- Next.js App Router (current setup)
- Standalone Node.js/Express server (future extraction)

## Usage

### In Next.js App

```typescript
import { appRouter, createTRPCContext } from "@workspace/server"
import { auth } from "@/lib/auth"

// In API route handler
const session = await auth()
const ctx = await createTRPCContext({ session })
```

### Creating a Router

Create a new router in `src/routers/`:

```typescript
import { z } from "zod"
import { publicProcedure, protectedProcedure, router } from "../trpc/procedures"

export const submissionRouter = router({
  list: publicProcedure
    .input(z.object({ status: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      // Your logic here
      return []
    }),

  create: protectedProcedure
    .input(z.object({ title: z.string(), code: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // ctx.session.user is available here
      return { id: "123" }
    }),
})
```

Then add it to `src/trpc/router.ts`.

