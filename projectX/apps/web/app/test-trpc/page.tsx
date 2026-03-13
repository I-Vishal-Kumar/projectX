"use client"

import { trpc } from "@/lib/trpc"
import { Button } from "@workspace/ui/components/button"
import { useState } from "react"

export default function TestTRPCPage() {
  const [userId, setUserId] = useState("123")

  // Test the user.getProfile query
  const { data, isLoading, error, refetch } = trpc.user.getProfile.useQuery({ id: userId })

  return (
    <div className="flex items-center justify-center min-h-svh p-8">
      <div className="flex flex-col items-center justify-center gap-6 max-w-2xl w-full">
        <h1 className="text-3xl font-bold">tRPC Test Page</h1>

        <div className="flex flex-col gap-4 w-full">
          <div className="flex gap-2">
            <input
              type="text"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="Enter user ID"
              className="px-4 py-2 border rounded-md flex-1"
            />
            <Button onClick={() => refetch()}>Test</Button>
          </div>

          <div className="p-6 border rounded-lg bg-muted">
            <h2 className="text-xl font-semibold mb-4">Response:</h2>

            {isLoading && (
              <p className="text-muted-foreground">Loading...</p>
            )}

            {error && (
              <div className="text-destructive">
                <p className="font-semibold">Error:</p>
                <pre className="mt-2 text-sm">{JSON.stringify(error, null, 2)}</pre>
              </div>
            )}

            {data !== undefined && data !== null && (
              <pre className="p-4 bg-background rounded text-sm overflow-auto">
                {JSON.stringify(data, null, 2)}
              </pre>
            )}

            {!isLoading && !error && (data === undefined || data === null) && (
              <p className="text-muted-foreground">No user found</p>
            )}
          </div>

          <div className="p-4 border rounded-lg bg-blue-50 dark:bg-blue-950">
            <p className="text-sm">
              <strong>Status:</strong>{" "}
              {isLoading
                ? "Loading..."
                : error
                  ? "❌ Error"
                  : data
                    ? "✅ Working!"
                    : "Ready"}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
