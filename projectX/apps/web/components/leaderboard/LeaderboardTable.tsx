'use client'

import { useState } from 'react'
import { motion } from 'motion/react'
import { Trophy, TrendingUp, TrendingDown, Minus, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { Avatar, AvatarFallback, AvatarImage } from '@workspace/ui/components/avatar'
import { Badge } from '@workspace/ui/components/badge'
import { Button } from '@workspace/ui/components/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@workspace/ui/components/tabs'
import { trpc } from '@/lib/trpc'
import { FadeIn } from '@/components/shared/FadeIn'
import { cn } from '@workspace/ui/lib/utils'
import { useSession } from 'next-auth/react'

type Category = 'top_reviewers' | 'most_improved' | 'most_active' | 'highest_rated'
type TimePeriod = 'weekly' | 'all_time'

const categoryLabels: Record<Category, string> = {
  top_reviewers: 'Top Reviewers',
  most_improved: 'Most Improved',
  most_active: 'Most Active',
  highest_rated: 'Highest Rated',
}

export function LeaderboardTable() {
  const { data: session } = useSession()
  const [currentCategory, setCurrentCategory] = useState<Category>('top_reviewers')
  const [timePeriod, setTimePeriod] = useState<TimePeriod>('weekly')

  // Weekly queries (one per category, only enabled for the current one)
  const topReviewersQuery = trpc.leaderboard.getTopReviewers.useQuery(
    { limit: 20 },
    { enabled: timePeriod === 'weekly' && currentCategory === 'top_reviewers' }
  )
  const mostImprovedQuery = trpc.leaderboard.getMostImproved.useQuery(
    { limit: 20 },
    { enabled: timePeriod === 'weekly' && currentCategory === 'most_improved' }
  )
  const mostActiveQuery = trpc.leaderboard.getMostActive.useQuery(
    { limit: 20 },
    { enabled: timePeriod === 'weekly' && currentCategory === 'most_active' }
  )
  const highestRatedQuery = trpc.leaderboard.getHighestRated.useQuery(
    { limit: 20 },
    { enabled: timePeriod === 'weekly' && currentCategory === 'highest_rated' }
  )

  // All-time query
  const allTimeQuery = trpc.leaderboard.getAllTimeLeaderboard.useQuery(
    { category: currentCategory, limit: 20 },
    { enabled: timePeriod === 'all_time' }
  )

  // My position
  const myPositionQuery = trpc.leaderboard.getMyPosition.useQuery(
    { category: currentCategory },
    { enabled: !!session?.user }
  )

  // Get current data based on period and category
  function getCurrentData(): { users: any[]; isLoading: boolean } {
    if (timePeriod === 'all_time') {
      return {
        users: allTimeQuery.data?.users ?? allTimeQuery.data?.data ?? [],
        isLoading: allTimeQuery.isLoading,
      }
    }

    const queryMap: Record<Category, typeof topReviewersQuery> = {
      top_reviewers: topReviewersQuery,
      most_improved: mostImprovedQuery,
      most_active: mostActiveQuery,
      highest_rated: highestRatedQuery,
    }

    const query = queryMap[currentCategory]
    return {
      users: query.data?.users ?? [],
      isLoading: query.isLoading,
    }
  }

  const { users, isLoading } = getCurrentData()
  const myPosition = myPositionQuery.data

  // Map users to ranking format
  const rankings = users.map((entry: any, index: number) => ({
    rank: index + 1,
    userId: entry.user?.id || entry.user?._id || `user-${index}`,
    user: entry.user,
    score: entry.score ?? 0,
    change: 0, // change tracking would need leaderboard history
  }))

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="h-5 w-5 text-yellow-500" />
    if (rank === 2) return <Trophy className="h-5 w-5 text-gray-400" />
    if (rank === 3) return <Trophy className="h-5 w-5 text-orange-600" />
    return null
  }

  const getChangeIcon = (change: number) => {
    if (change > 0) return <TrendingUp className="h-4 w-4 text-green-600" />
    if (change < 0) return <TrendingDown className="h-4 w-4 text-red-600" />
    return <Minus className="h-4 w-4 text-muted-foreground" />
  }

  return (
    <div className="space-y-6">
      <FadeIn>
        <div>
          <h1 className="text-3xl font-heading font-bold">Leaderboard</h1>
          <p className="text-muted-foreground mt-1">
            Top performers across different categories
          </p>
        </div>
      </FadeIn>

      {/* Time Period Toggle */}
      <FadeIn delay={0.05}>
        <div className="flex gap-2">
          <Button
            variant={timePeriod === 'weekly' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTimePeriod('weekly')}
          >
            This Week
          </Button>
          <Button
            variant={timePeriod === 'all_time' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTimePeriod('all_time')}
          >
            All Time
          </Button>
        </div>
      </FadeIn>

      <FadeIn delay={0.1}>
        <Tabs value={currentCategory} onValueChange={(value: any) => setCurrentCategory(value)}>
          <TabsList className="grid w-full grid-cols-4">
            {(Object.keys(categoryLabels) as Category[]).map((cat) => (
              <TabsTrigger key={cat} value={cat}>
                {categoryLabels[cat]}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value={currentCategory} className="mt-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{categoryLabels[currentCategory]}</CardTitle>
                  <div className="flex items-center gap-2">
                    {myPosition?.rank != null && (
                      <Badge variant="secondary">
                        Your Rank: #{myPosition.rank}
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : rankings.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-muted-foreground">No rankings available yet</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {/* Top 3 Podium */}
                    {rankings.slice(0, 3).length > 0 && (
                      <div className="grid grid-cols-3 gap-4 mb-6">
                        {[1, 0, 2].map((idx) => {
                          const ranking = rankings[idx]
                          if (!ranking) return null
                          const isTop = idx === 0
                          return (
                            <motion.div
                              key={ranking.userId}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: idx * 0.1, duration: 0.3 }}
                              className={cn(
                                'flex flex-col items-center p-4 rounded-lg border-2',
                                isTop
                                  ? 'border-yellow-500 bg-yellow-500/5 order-2'
                                  : 'border-border order-1'
                              )}
                            >
                              <div className="text-2xl font-bold mb-2">{getRankIcon(ranking.rank)}</div>
                              <Avatar className="h-16 w-16 mb-2">
                                <AvatarImage src={ranking.user?.avatar} />
                                <AvatarFallback>{ranking.user?.name?.[0] ?? '?'}</AvatarFallback>
                              </Avatar>
                              <p className="font-semibold text-sm">{ranking.user?.name ?? 'Unknown'}</p>
                              <p className="text-2xl font-bold text-primary mt-2">
                                {typeof ranking.score === 'number' ? ranking.score.toLocaleString() : ranking.score}
                              </p>
                            </motion.div>
                          )
                        })}
                      </div>
                    )}

                    {/* Rest of rankings */}
                    <div className="space-y-1">
                      {rankings.slice(3).map((ranking: any, index: number) => (
                        <motion.div
                          key={ranking.userId}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: (index + 3) * 0.05, duration: 0.3 }}
                        >
                          <Link
                            href={`/profile/${ranking.userId}`}
                            className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors group"
                          >
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <span className="text-sm font-bold w-8 text-muted-foreground">
                                #{ranking.rank}
                              </span>
                              <Avatar className="h-10 w-10">
                                <AvatarImage src={ranking.user?.avatar} />
                                <AvatarFallback>{ranking.user?.name?.[0] ?? '?'}</AvatarFallback>
                              </Avatar>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium truncate">{ranking.user?.name ?? 'Unknown'}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="text-right">
                                <p className="font-semibold">
                                  {typeof ranking.score === 'number' ? ranking.score.toLocaleString() : ranking.score}
                                </p>
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                  {getChangeIcon(ranking.change)}
                                  <span>{Math.abs(ranking.change)}</span>
                                </div>
                              </div>
                            </div>
                          </Link>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </FadeIn>
    </div>
  )
}
