'use client'

import { Filter } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@workspace/ui/components/select'
import { ReviewList } from '@/components/reviews/ReviewList'
import { ReviewStatusType } from '@/types'
import { useState } from 'react'
import { FadeIn } from '@/components/shared/FadeIn'

export default function ReviewsPage() {
  const [statusFilter, setStatusFilter] = useState<ReviewStatusType | undefined>()

  return (
    <div className="space-y-6 p-6">
      <FadeIn>
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold">Reviews</h1>
            <p className="text-muted-foreground mt-1">
              View and manage code reviews
            </p>
          </div>
        </div>
      </FadeIn>

      <FadeIn delay={0.1}>
        <div className="flex gap-4">
          <Select
            value={statusFilter || 'all'}
            onValueChange={(value) =>
              setStatusFilter(value === 'all' ? undefined : (value as ReviewStatusType))
            }
          >
            <SelectTrigger className="w-full sm:w-[180px]">
              <Filter className="mr-2 h-4 w-4" />
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="submitted">Submitted</SelectItem>
              <SelectItem value="accepted">Accepted</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </FadeIn>

      <FadeIn delay={0.2}>
        <ReviewList statusFilter={statusFilter} />
      </FadeIn>
    </div>
  )
}
