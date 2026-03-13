'use client'

import { motion } from 'motion/react'
import { Clock, Code, MessageSquare, Trophy, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { Button } from '@workspace/ui/components/button'
import { Badge } from '@workspace/ui/components/badge'
import { trpc } from '@/lib/trpc'
import { useSession } from 'next-auth/react'
// Simple relative time formatter
function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)
  
  if (diffInSeconds < 60) return 'just now'
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`
  return `${Math.floor(diffInSeconds / 604800)} weeks ago`
}

export function RecentActivity() {
  const { data: session } = useSession()
  const submissionsQuery = trpc.submission.getByUser.useQuery(
    { page: 1, limit: 5 },
    { enabled: !!session?.user }
  )
  const reviewsQuery = trpc.review.getUserReviews.useQuery(
    { page: 1, limit: 5 },
    { enabled: !!session?.user }
  )
  const transactionsQuery = trpc.points.getTransactions.useQuery(
    { limit: 5 },
    { enabled: !!session?.user }
  )

  const submissions = submissionsQuery.data?.data ?? []
  const reviews = reviewsQuery.data?.reviews ?? []
  const transactions = transactionsQuery.data ?? []

  // Combine and sort activities
  const activities = [
    ...submissions.slice(0, 3).map((sub) => ({
      id: sub.id,
      type: 'submission' as const,
      title: sub.title,
      description: `Created submission in ${sub.language}`,
      timestamp: new Date(sub.createdAt),
      link: `/submissions/${sub.id}`,
      icon: Code,
    })),
    ...reviews.slice(0, 3).map((review) => ({
      id: review.id,
      type: 'review' as const,
      title: `Review for submission`,
      description: `Rated ${review.rating}/5 stars`,
      timestamp: new Date(review.createdAt),
      link: `/reviews/${review.id}`,
      icon: MessageSquare,
    })),
    ...transactions.slice(0, 2).map((txn) => ({
      id: txn.id,
      type: 'points' as const,
      title: 'Points Earned',
      description: `+${txn.amount} points`,
      timestamp: new Date(txn.createdAt),
      link: '/points',
      icon: Trophy,
    })),
  ]
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .slice(0, 5)

  if (!session?.user) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Recent Activity</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/activity">
                View All
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-8">
            Sign in to see recent activity
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Recent Activity</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/activity">
              View All
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No recent activity
            </p>
          ) : (
            activities.map((activity, index) => {
              const Icon = activity.icon
              return (
                <motion.div
                  key={activity.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1, duration: 0.3 }}
                >
                  <Link
                    href={activity.link}
                    className="flex items-start gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors group"
                  >
                    <div className="rounded-full bg-primary/10 p-2 group-hover:bg-primary/20 transition-colors">
                      <Icon className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{activity.title}</p>
                      <p className="text-xs text-muted-foreground">{activity.description}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Clock className="h-3 w-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">
                          {formatRelativeTime(activity.timestamp)}
                        </span>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {activity.type}
                    </Badge>
                  </Link>
                </motion.div>
              )
            })
          )}
        </div>
      </CardContent>
    </Card>
  )
}
