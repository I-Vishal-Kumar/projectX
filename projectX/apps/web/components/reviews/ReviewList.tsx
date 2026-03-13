'use client'

import { useState } from 'react'
import { motion } from 'motion/react'
import { Star, MessageSquare, Clock, ChevronLeft, ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { Card, CardContent, CardFooter, CardHeader } from '@workspace/ui/components/card'
import { Badge } from '@workspace/ui/components/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@workspace/ui/components/avatar'
import { Button } from '@workspace/ui/components/button'
import { trpc } from '@/lib/trpc'
import { ReviewStatus, ReviewStatusType } from '@/types'
import { FadeIn } from '@/components/shared/FadeIn'
import { cn } from '@workspace/ui/lib/utils'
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

const statusConfig = {
  [ReviewStatus.DRAFT]: { label: 'Draft', variant: 'outline' as const, color: 'bg-gray-500/10 text-gray-600' },
  [ReviewStatus.SUBMITTED]: { label: 'Submitted', variant: 'default' as const, color: 'bg-blue-500/10 text-blue-600' },
  [ReviewStatus.ACCEPTED]: { label: 'Accepted', variant: 'secondary' as const, color: 'bg-green-500/10 text-green-600' },
  [ReviewStatus.REJECTED]: { label: 'Rejected', variant: 'destructive' as const, color: 'bg-red-500/10 text-red-600' },
}

interface ReviewListProps {
  statusFilter?: ReviewStatusType
  userId?: string
}

const PAGE_SIZE = 10

export function ReviewList({ statusFilter, userId }: ReviewListProps) {
  const { data: session } = useSession()
  const [page, setPage] = useState(1)

  const reviewsQuery = trpc.review.getUserReviews.useQuery(
    { userId, page, limit: PAGE_SIZE },
    { enabled: !!session?.user }
  )

  const reviews = reviewsQuery.data ?? []
  const filteredReviews = reviews.filter((review: any) => {
    const matchesStatus = !statusFilter || review.status === statusFilter
    return matchesStatus
  })

  const hasMore = reviews.length === PAGE_SIZE

  if (!session?.user) {
    return (
      <FadeIn>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Sign in to view reviews.</p>
        </div>
      </FadeIn>
    )
  }

  if (reviewsQuery.isLoading) {
    return <div className="text-center py-12">Loading reviews...</div>
  }

  if (filteredReviews.length === 0 && page === 1) {
    return (
      <FadeIn>
        <div className="text-center py-12">
          <p className="text-muted-foreground">No reviews found</p>
        </div>
      </FadeIn>
    )
  }

  return (
    <div className="space-y-4">
      {filteredReviews.map((review: any, index: number) => {
        const status = statusConfig[review.status as ReviewStatusType]
        return (
          <motion.div
            key={review.id || review._id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05, duration: 0.3 }}
            whileHover={{ y: -2, transition: { duration: 0.2 } }}
          >
            <Card className="transition-shadow duration-200 hover:shadow-lg">
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      {review.reviewer && (
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={review.reviewer.avatar} alt={review.reviewer.name} />
                          <AvatarFallback>{review.reviewer.name[0]}</AvatarFallback>
                        </Avatar>
                      )}
                      <div>
                        <p className="font-medium">{review.reviewer?.name || 'Unknown'}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {formatRelativeTime(review.createdAt)}
                        </div>
                      </div>
                    </div>
                    {review.submission && (
                      <Link href={`/submissions/${review.submissionId}`}>
                        <p className="text-sm text-muted-foreground hover:text-primary transition-colors">
                          Review for: {review.submission.title}
                        </p>
                      </Link>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {status && (
                      <Badge variant={status.variant} className={cn('text-xs', status.color)}>
                        {status.label}
                      </Badge>
                    )}
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={cn(
                            'h-4 w-4',
                            i < review.rating
                              ? 'fill-yellow-400 text-yellow-400'
                              : 'text-muted-foreground'
                          )}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent>
                <p className="text-sm line-clamp-2">{review.overallFeedback}</p>
                <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>{review.comments?.length ?? 0} comments</span>
                  </div>
                </div>
              </CardContent>

              <CardFooter>
                <Button variant="ghost" className="w-full" asChild>
                  <Link href={`/reviews/${review.id || review._id}`}>View Details</Link>
                </Button>
              </CardFooter>
            </Card>
          </motion.div>
        )
      })}

      {/* Pagination */}
      <div className="flex items-center justify-between pt-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page === 1 || reviewsQuery.isFetching}
        >
          <ChevronLeft className="mr-1 h-4 w-4" />
          Previous
        </Button>
        <span className="text-sm text-muted-foreground">Page {page}</span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPage((p) => p + 1)}
          disabled={!hasMore || reviewsQuery.isFetching}
        >
          Next
          <ChevronRight className="ml-1 h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
