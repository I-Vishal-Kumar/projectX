'use client'

import { use } from 'react'
import { SubmissionForm } from '@/components/submissions/SubmissionForm'
import { trpc } from '@/lib/trpc'
import { Loader2 } from 'lucide-react'

export default function EditSubmissionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { data: submission, isLoading, error } = trpc.submission.getById.useQuery({ id })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (error || !submission) {
    return (
      <div className="container mx-auto">
        <div className="text-center py-20">
          <h2 className="text-2xl font-bold">Submission not found</h2>
          <p className="text-muted-foreground mt-2">
            {error?.message || 'The submission you are trying to edit could not be found.'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-heading font-bold">Edit Submission</h1>
        <p className="text-muted-foreground">
          Update your code submission
        </p>
      </div>
      <SubmissionForm
        submissionId={id}
        initialData={{
          title: submission.title,
          description: submission.description,
          code: submission.code,
          language: submission.language,
          githubUrl: submission.githubUrl ?? undefined,
        }}
      />
    </div>
  )
}
