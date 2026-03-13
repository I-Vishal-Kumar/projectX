import { appRouter, createTRPCContext } from "@workspace/server"
import type { AuthSession } from "@workspace/server"
import { auth } from "@/lib/auth"

/**
 * Simple test endpoint to verify tRPC is working
 * GET /api/test-trpc
 *
 * This endpoint calls the user.getProfile procedure directly
 * to test if tRPC is properly set up
 */
export async function GET() {
  try {
    // Get auth session and convert to AuthSession type
    const authResult = await auth().catch(() => null)
    const session: AuthSession = authResult?.user
      ? { user: { id: authResult.user.id ?? "", email: authResult.user.email ?? "", name: authResult.user.name ?? undefined } }
      : null

    // Create tRPC context
    const ctx = await createTRPCContext({ session })

    // Create a caller to test the router
    const caller = appRouter.createCaller(ctx)

    // Call the user.getProfile procedure
    const result = await caller.user.getProfile({ id: "123" })

    return Response.json(
      {
        success: true,
        message: "tRPC is working!",
        data: result,
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    )
  } catch (error) {
    return Response.json(
      {
        success: false,
        message: "tRPC test failed",
        error: error instanceof Error ? error.message : "Unknown error",
        stack: error instanceof Error ? error.stack : undefined,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    )
  }
}

