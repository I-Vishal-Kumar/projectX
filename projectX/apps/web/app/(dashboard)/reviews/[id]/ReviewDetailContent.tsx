'use client'

import { ReviewDetail } from "@/components/reviews"

export function ReviewDetailContent({ reviewId }: { reviewId: string }) {
  return (
    <div className="p-6">
      <ReviewDetail reviewId={reviewId} />
    </div>
  )
}
  