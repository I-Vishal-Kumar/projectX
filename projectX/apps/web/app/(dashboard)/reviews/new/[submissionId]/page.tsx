'use client'

import { use } from 'react'
import { ReviewPage } from '@/components/reviews/ReviewPage'
import { trpc } from '@/lib/trpc'

export default function NewReviewPage({ params }: { params: Promise<{ submissionId: string }> }) {
  const { submissionId } = use(params)
  const submissionQuery = trpc.submission.getById.useQuery({ id: submissionId })
  const submission = submissionQuery.data

  if (submissionQuery.isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-muted-foreground">Loading submission...</p>
      </div>
    )
  }

  if (!submission) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-muted-foreground">Submission not found</p>
      </div>
    )
  }

  return <ReviewPage submissionId={submissionId} projectName={submission.title || 'NextJS Project'} />
}
