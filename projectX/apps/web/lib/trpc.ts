"use client"

import { createTRPCReact } from "@trpc/react-query"
import { httpBatchLink } from "@trpc/client"
import { QueryClient } from "@tanstack/react-query"
import type { AppRouter } from "@workspace/server"

export const trpc = createTRPCReact<AppRouter>()

/**
 * Get tRPC client
 * Use this in components that need direct client access
 */
export function getTRPCClient() {
  return trpc.createClient({
    links: [
      httpBatchLink({
        url: "/api/trpc",
        // Optional: Add headers, credentials, etc.
        // headers() {
        //   return {
        //     authorization: getAuthToken(),
        //   }
        // },
      }),
    ],
  })
}

/**
 * Create a new QueryClient instance
 * This will be used in the providers
 */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 1000, // 5 seconds
        refetchOnWindowFocus: false,
      },
    },
  })
}

