'use client'

import { motion } from 'motion/react'
import { Trophy, TrendingUp, History } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@workspace/ui/components/tabs'
import { trpc } from '@/lib/trpc'
import { FadeIn } from '@/components/shared/FadeIn'
import { useSession } from 'next-auth/react'

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)
  
  if (diffInSeconds < 60) return 'just now'
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`
  return `${Math.floor(diffInSeconds / 604800)}w ago`
}

export function PointsDisplay() {
  const { data: session } = useSession()
  const pointsQuery = trpc.points.getUserPoints.useQuery({}, { enabled: !!session?.user })
  const transactionsQuery = trpc.points.getTransactions.useQuery(
    { limit: 50 },
    { enabled: !!session?.user }
  )

  const points = pointsQuery.data
  const transactions = transactionsQuery.data ?? []

  if (!session?.user) {
    return (
      <div className="space-y-6">
        <FadeIn>
          <div>
            <h1 className="text-3xl font-heading font-bold">Points</h1>
            <p className="text-muted-foreground mt-1">Sign in to view your points</p>
          </div>
        </FadeIn>
      </div>
    )
  }

  if (pointsQuery.isLoading) {
    return (
      <div className="space-y-6">
        <FadeIn>
          <div>
            <h1 className="text-3xl font-heading font-bold">Points</h1>
            <p className="text-muted-foreground mt-1">Loading points...</p>
          </div>
        </FadeIn>
      </div>
    )
  }

  if (!points) return null

  return (
    <div className="space-y-6">
      <FadeIn>
        <div>
          <h1 className="text-3xl font-heading font-bold">Points</h1>
          <p className="text-muted-foreground mt-1">Track your points and achievements</p>
        </div>
      </FadeIn>

      <FadeIn delay={0.1}>
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Points</CardTitle>
            </CardHeader>
            <CardContent>
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.3 }}
                className="text-3xl font-bold"
              >
                {points.totalPoints.toLocaleString()}
              </motion.div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Review Points</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{points.reviewPoints.toLocaleString()}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Submission Points</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{points.submissionPoints.toLocaleString()}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Weekly Points</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary">{points.weeklyPoints.toLocaleString()}</div>
            </CardContent>
          </Card>
        </div>
      </FadeIn>

      <FadeIn delay={0.2}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Transaction History
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {transactions.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No transactions yet</p>
              ) : (
                transactions.map((txn, index) => (
                  <motion.div
                    key={txn.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05, duration: 0.3 }}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="rounded-full bg-primary/10 p-2">
                        <Trophy className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{txn.description || 'Points earned'}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatRelativeTime(txn.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-green-600" />
                      <span className="font-semibold text-green-600">+{txn.amount}</span>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </FadeIn>
    </div>
  )
}
