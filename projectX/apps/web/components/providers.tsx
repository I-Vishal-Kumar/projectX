"use client"

import * as React from "react"
import { ThemeProvider as NextThemesProvider } from "next-themes"
import { SessionProvider } from "next-auth/react"
import { QueryClientProvider } from "@tanstack/react-query"
import { trpc, getTRPCClient, createQueryClient } from "@/lib/trpc"
import { useState } from "react"

export function Providers({ children }: { children: React.ReactNode }) {
  // Create a new QueryClient instance for each app render
  // This ensures we don't share state between different users/sessions
  const [queryClient] = useState(() => createQueryClient())
  const [trpcClient] = useState(() => getTRPCClient())

  return (
    <SessionProvider>
      <trpc.Provider client={trpcClient} queryClient={queryClient}>
        <QueryClientProvider client={queryClient}>
          <NextThemesProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
            enableColorScheme
          >
            {children}
          </NextThemesProvider>
        </QueryClientProvider>
      </trpc.Provider>
    </SessionProvider>
  )
}
