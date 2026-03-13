'use client'

import { useState } from 'react'
import { Search, Filter, Clock, Star, BarChart3, Users } from 'lucide-react'
import { Input } from '@workspace/ui/components/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@workspace/ui/components/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@workspace/ui/components/tabs'
import { Card, CardContent } from '@workspace/ui/components/card'
import { Badge } from '@workspace/ui/components/badge'
import { ReviewQueueCard } from './ReviewQueueCard'
import { trpc } from '@/lib/trpc'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { FadeIn } from '@/components/shared/FadeIn'
import { useSession } from 'next-auth/react'

export function ReviewQueueList() {
  const { data: session } = useSession()
  const [filters, setFilters] = useState<{
    difficulty?: 'beginner' | 'intermediate' | 'advanced'
    language?: string
    minPoints?: number
  }>({})
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'points' | 'priority'>('newest')
  const [searchQuery, setSearchQuery] = useState('')

  const availableQuery = trpc.reviewQueue.listAvailable.useQuery({
    difficulty: filters.difficulty,
    minPointsReward: filters.minPoints,
    page: 1,
    limit: 20,
  })
  const claimedQuery = trpc.reviewQueue.getMyClaimed.useQuery(
    { page: 1, limit: 20 },
    { enabled: !!session?.user }
  )
  const statsQuery = trpc.reviewQueue.getQueueStats.useQuery()

  const availableReviews = availableQuery.data?.data ?? []
  const claimedReviews = claimedQuery.data?.data ?? []
  const stats = statsQuery.data

  const filteredAvailable = availableReviews
    .filter((item: any) => {
      const matchesSearch = item.submission?.title?.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesDifficulty = !filters.difficulty || item.difficulty === filters.difficulty
      const matchesLanguage = !filters.language || item.submission?.language === filters.language
      const matchesPoints = !filters.minPoints || item.pointsReward >= filters.minPoints
      return matchesSearch && matchesDifficulty && matchesLanguage && matchesPoints
    })
    .sort((a: any, b: any) => {
      if (sortBy === 'points') return b.pointsReward - a.pointsReward
      if (sortBy === 'priority') {
        const priorityOrder: Record<string, number> = { high: 3, medium: 2, low: 1 }
        return (priorityOrder[b.priority] ?? 0) - (priorityOrder[a.priority] ?? 0)
      }
      if (sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })

  // Extract unique languages from available reviews for the filter
  const languages = [...new Set(
    availableReviews
      .map((item: any) => item.submission?.language)
      .filter(Boolean) as string[]
  )].sort()

  return (
    <div className="space-y-6">
      <FadeIn>
        <div>
          <h1 className="text-3xl font-heading font-bold">Review Queue</h1>
          <p className="text-muted-foreground mt-1">
            Claim reviews and earn points by helping others improve their code
          </p>
        </div>
      </FadeIn>

      {/* Queue Stats Banner */}
      {stats && (
        <FadeIn delay={0.05}>
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="rounded-full bg-blue-500/10 p-2">
                  <BarChart3 className="h-4 w-4 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.open}</p>
                  <p className="text-xs text-muted-foreground">Pending Reviews</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="rounded-full bg-yellow-500/10 p-2">
                  <Users className="h-4 w-4 text-yellow-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.claimed + stats.inProgress}</p>
                  <p className="text-xs text-muted-foreground">In Progress</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="rounded-full bg-green-500/10 p-2">
                  <Star className="h-4 w-4 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.completed}</p>
                  <p className="text-xs text-muted-foreground">Completed</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="rounded-full bg-purple-500/10 p-2">
                  <Clock className="h-4 w-4 text-purple-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {stats.averageWaitTimeMinutes != null
                      ? `${Math.round(stats.averageWaitTimeMinutes)}m`
                      : 'N/A'}
                  </p>
                  <p className="text-xs text-muted-foreground">Avg. Wait</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </FadeIn>
      )}

      <FadeIn delay={0.1}>
        <Tabs defaultValue="available" className="space-y-4">
          <TabsList>
            <TabsTrigger value="available">
              Available ({availableReviews.length})
            </TabsTrigger>
            <TabsTrigger value="claimed">
              My Reviews ({claimedReviews.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="available" className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search submissions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select
                value={filters.difficulty || 'all'}
                onValueChange={(value) =>
                  setFilters((prev) => ({
                    ...prev,
                    difficulty: value === 'all' ? undefined : (value as any),
                  }))
                }
              >
                <SelectTrigger className="w-full sm:w-[150px]">
                  <SelectValue placeholder="Difficulty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Levels</SelectItem>
                  <SelectItem value="beginner">Beginner</SelectItem>
                  <SelectItem value="intermediate">Intermediate</SelectItem>
                  <SelectItem value="advanced">Advanced</SelectItem>
                </SelectContent>
              </Select>
              {languages.length > 0 && (
                <Select
                  value={filters.language || 'all'}
                  onValueChange={(value) =>
                    setFilters((prev) => ({
                      ...prev,
                      language: value === 'all' ? undefined : value,
                    }))
                  }
                >
                  <SelectTrigger className="w-full sm:w-[150px]">
                    <SelectValue placeholder="Language" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Languages</SelectItem>
                    {languages.map((lang) => (
                      <SelectItem key={lang} value={lang}>
                        {lang}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
                <SelectTrigger className="w-full sm:w-[150px]">
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest</SelectItem>
                  <SelectItem value="oldest">Oldest</SelectItem>
                  <SelectItem value="points">Most Points</SelectItem>
                  <SelectItem value="priority">Priority</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {availableQuery.isLoading ? (
              <div className="flex items-center justify-center py-12">
                <LoadingSpinner size="lg" />
              </div>
            ) : filteredAvailable.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No reviews available</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredAvailable.map((item: any, index: number) => (
                  <ReviewQueueCard key={item.id} item={item} index={index} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="claimed" className="space-y-4">
            {claimedQuery.isLoading ? (
              <div className="flex items-center justify-center py-12">
                <LoadingSpinner size="lg" />
              </div>
            ) : claimedReviews.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">
                  {session?.user ? 'No claimed reviews' : 'Sign in to view claimed reviews'}
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {claimedReviews.map((item: any, index: number) => (
                  <ReviewQueueCard key={item.id} item={item} index={index} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </FadeIn>
    </div>
  )
}
