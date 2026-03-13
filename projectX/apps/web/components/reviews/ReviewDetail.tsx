'use client'

import { useState } from 'react'
import { motion } from 'motion/react'
import { Star, CheckCircle2, XCircle, AlertCircle, Clock, Loader2, ChevronDown, ChevronUp } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { Badge } from '@workspace/ui/components/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@workspace/ui/components/avatar'
import { Button } from '@workspace/ui/components/button'
import { Textarea } from '@workspace/ui/components/textarea'
import { trpc } from '@/lib/trpc'
import { ReviewStatus } from '@/types'
import { FadeIn } from '@/components/shared/FadeIn'
import { CodeDiffViewer } from '@/components/shared/CodeDiffViewer'
import { cn } from '@workspace/ui/lib/utils'
import { useSession } from 'next-auth/react'

interface ReviewDetailProps {
  reviewId: string
}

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

type ResponseAction = 'accept' | 'reject' | 'clarify' | null

export function ReviewDetail({ reviewId }: ReviewDetailProps) {
  const { data: session } = useSession()
  const reviewQuery = trpc.review.getById.useQuery({ id: reviewId })
  const review = reviewQuery.data
  const isAuthor = review?.submission?.authorId === session?.user?.id
  const utils = trpc.useUtils()

  // Response action state
  const [activeAction, setActiveAction] = useState<ResponseAction>(null)
  const [responseMessage, setResponseMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const acceptMutation = trpc.review.acceptReview.useMutation({
    onSuccess: () => {
      utils.review.getById.invalidate({ id: reviewId })
      setActiveAction(null)
      setResponseMessage('')
      setSuccessMessage('Review accepted successfully!')
      setTimeout(() => setSuccessMessage(null), 4000)
    },
  })

  const rejectMutation = trpc.review.rejectReview.useMutation({
    onSuccess: () => {
      utils.review.getById.invalidate({ id: reviewId })
      setActiveAction(null)
      setResponseMessage('')
      setSuccessMessage('Review rejected.')
      setTimeout(() => setSuccessMessage(null), 4000)
    },
  })

  const clarifyMutation = trpc.review.requestClarification.useMutation({
    onSuccess: () => {
      utils.review.getById.invalidate({ id: reviewId })
      setActiveAction(null)
      setResponseMessage('')
      setSuccessMessage('Clarification request sent.')
      setTimeout(() => setSuccessMessage(null), 4000)
    },
  })

  // Diff query
  const diffQuery = trpc.review.getDiff.useQuery(
    { reviewId },
    { enabled: !!review }
  )
  const diff = diffQuery.data
  const [showDiff, setShowDiff] = useState(false)

  const isMutating = acceptMutation.isPending || rejectMutation.isPending || clarifyMutation.isPending

  function handleSubmitResponse() {
    if (!activeAction) return

    if (activeAction === 'accept') {
      acceptMutation.mutate({ reviewId, message: responseMessage || undefined })
    } else if (activeAction === 'reject') {
      if (!responseMessage.trim()) return
      rejectMutation.mutate({ reviewId, rejectionReason: responseMessage, message: undefined })
    } else if (activeAction === 'clarify') {
      if (!responseMessage.trim()) return
      clarifyMutation.mutate({ reviewId, clarificationRequest: responseMessage, message: undefined })
    }
  }

  if (reviewQuery.isLoading) {
    return (
      <FadeIn>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Loading review...</p>
        </div>
      </FadeIn>
    )
  }
  
  if (!review) {
    return (
      <FadeIn>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Review not found</p>
        </div>
      </FadeIn>
    )
  }

  const statusConfig = {
    [ReviewStatus.DRAFT]: { label: 'Draft', variant: 'outline' as const, color: 'bg-gray-500/10 text-gray-600' },
    [ReviewStatus.SUBMITTED]: { label: 'Submitted', variant: 'default' as const, color: 'bg-blue-500/10 text-blue-600' },
    [ReviewStatus.ACCEPTED]: { label: 'Accepted', variant: 'secondary' as const, color: 'bg-green-500/10 text-green-600' },
    [ReviewStatus.REJECTED]: { label: 'Rejected', variant: 'destructive' as const, color: 'bg-red-500/10 text-red-600' },
  }
  
  const status = statusConfig[review.status]

  const mutationError = acceptMutation.error?.message || rejectMutation.error?.message || clarifyMutation.error?.message

  return (
    <div className="space-y-6">
      <FadeIn>
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  {review.reviewer && (
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={review.reviewer.avatar} alt={review.reviewer.name} />
                      <AvatarFallback>{review.reviewer.name[0]}</AvatarFallback>
                    </Avatar>
                  )}
                  <div>
                    <h2 className="text-xl font-heading font-semibold">
                      {review.reviewer?.name || 'Unknown Reviewer'}
                    </h2>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="h-4 w-4" />
                      {formatRelativeTime(review.createdAt)}
                    </div>
                  </div>
                </div>
                {review.submission && (
                  <p className="text-sm text-muted-foreground">
                    Review for: <span className="font-medium">{review.submission.title}</span>
                  </p>
                )}
              </div>
              <div className="flex flex-col items-end gap-2">
                <Badge variant={status.variant} className={cn('text-sm', status.color)}>
                  {status.label}
                </Badge>
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={cn(
                        'h-5 w-5',
                        i < review.rating
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-muted-foreground'
                      )}
                    />
                  ))}
                  <span className="ml-2 text-sm font-medium">{review.rating}/5</span>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            <div>
              <h3 className="font-semibold mb-2">Overall Feedback</h3>
              <p className="text-sm leading-relaxed">{review.overallFeedback}</p>
            </div>

            <div className="border-t" />

            <div>
              <h3 className="font-semibold mb-4">Code Comments ({review.comments.length})</h3>
              <div className="space-y-4">
                {review.comments.map((comment: any, index: number) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="border rounded-lg p-4 space-y-3"
                  >
                    {comment.lineNumber && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>Line {comment.lineNumber}</span>
                      </div>
                    )}
                    <div className="bg-muted rounded p-3 font-mono text-sm">
                      <pre className="whitespace-pre-wrap">{comment.codeSnippet}</pre>
                    </div>
                    <p className="text-sm">{comment.comment}</p>
                    {comment.suggestion && (
                      <div className="bg-primary/5 border-l-2 border-primary p-3 rounded">
                        <p className="text-xs font-medium mb-1">Suggestion:</p>
                        <p className="text-sm">{comment.suggestion}</p>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Diff Viewer */}
            {diff && diff.originalCode && diff.suggestedCode && (
              <div className="border-t pt-4">
                <Button
                  variant="ghost"
                  className="w-full justify-between"
                  onClick={() => setShowDiff(!showDiff)}
                >
                  <span className="font-semibold">View Code Diff</span>
                  {showDiff ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </Button>
                {showDiff && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="mt-3"
                  >
                    <CodeDiffViewer
                      originalCode={diff.originalCode}
                      modifiedCode={diff.suggestedCode}
                    />
                  </motion.div>
                )}
              </div>
            )}

            {/* Success message */}
            {successMessage && (
              <div className="bg-green-500/10 border border-green-500/20 text-green-700 dark:text-green-400 rounded-lg p-3 text-sm flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                {successMessage}
              </div>
            )}

            {/* Error message */}
            {mutationError && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-700 dark:text-red-400 rounded-lg p-3 text-sm flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                {mutationError}
              </div>
            )}

            {/* Author response actions */}
            {isAuthor && review.status === ReviewStatus.SUBMITTED && (
              <div className="pt-4 border-t space-y-4">
                {/* Action buttons */}
                {!activeAction && (
                  <div className="flex gap-3">
                    <Button
                      className="flex-1"
                      variant="default"
                      onClick={() => setActiveAction('accept')}
                      disabled={isMutating}
                    >
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Accept Review
                    </Button>
                    <Button
                      className="flex-1"
                      variant="outline"
                      onClick={() => setActiveAction('clarify')}
                      disabled={isMutating}
                    >
                      <AlertCircle className="mr-2 h-4 w-4" />
                      Request Clarification
                    </Button>
                    <Button
                      className="flex-1"
                      variant="destructive"
                      onClick={() => setActiveAction('reject')}
                      disabled={isMutating}
                    >
                      <XCircle className="mr-2 h-4 w-4" />
                      Reject Review
                    </Button>
                  </div>
                )}

                {/* Response form */}
                {activeAction && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-3 rounded-lg border p-4"
                  >
                    <h4 className="font-semibold text-sm">
                      {activeAction === 'accept' && 'Accept Review'}
                      {activeAction === 'reject' && 'Reject Review'}
                      {activeAction === 'clarify' && 'Request Clarification'}
                    </h4>
                    <Textarea
                      placeholder={
                        activeAction === 'accept'
                          ? 'Optional: Add a thank-you message...'
                          : activeAction === 'reject'
                            ? 'Please provide a reason for rejection...'
                            : 'What would you like the reviewer to clarify?'
                      }
                      value={responseMessage}
                      onChange={(e) => setResponseMessage(e.target.value)}
                      rows={3}
                      className="resize-none"
                    />
                    <div className="flex gap-2 justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setActiveAction(null)
                          setResponseMessage('')
                        }}
                        disabled={isMutating}
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        variant={activeAction === 'reject' ? 'destructive' : 'default'}
                        onClick={handleSubmitResponse}
                        disabled={
                          isMutating ||
                          ((activeAction === 'reject' || activeAction === 'clarify') && !responseMessage.trim())
                        }
                      >
                        {isMutating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {activeAction === 'accept' && 'Confirm Accept'}
                        {activeAction === 'reject' && 'Confirm Reject'}
                        {activeAction === 'clarify' && 'Send Request'}
                      </Button>
                    </div>
                  </motion.div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </FadeIn>
    </div>
  )
}
