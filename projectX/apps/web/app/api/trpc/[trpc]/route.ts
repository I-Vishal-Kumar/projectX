import { fetchRequestHandler } from "@trpc/server/adapters/fetch"
import { appRouter, createTRPCContext } from "@workspace/server"
import type { AuthSession } from "@workspace/server"
import { auth } from "@/lib/auth"

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: async () => {
      // Get auth session from NextAuth and convert to AuthSession type
      const authResult = await auth().catch(() => null)
      const session: AuthSession = authResult?.user
        ? { user: { id: authResult.user.id ?? "", email: authResult.user.email ?? "", name: authResult.user.name ?? undefined } }
        : null

      // Create context with session
      return createTRPCContext({ session })
    },
    onError:
      process.env.NODE_ENV === "development"
        ? ({ path, error }) => {
            console.error(
              `❌ tRPC failed on ${path ?? "<no-path>"}: ${error.message}`
            )
          }
        : undefined,
  })

export { handler as GET, handler as POST }

