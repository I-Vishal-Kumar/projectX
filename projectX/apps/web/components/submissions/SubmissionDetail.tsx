'use client'

import { useState } from 'react'
import { motion } from 'motion/react'
import { Clock, Code, MessageSquare, Star, ArrowLeft, Pencil, Trash2, Share2, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { Badge } from '@workspace/ui/components/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@workspace/ui/components/avatar'
import { Button } from '@workspace/ui/components/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@workspace/ui/components/tabs'
import { CodeViewer } from './CodeViewer'
import { CodeDiffViewer } from '@/components/shared/CodeDiffViewer'
import { trpc } from '@/lib/trpc'
import { useSession } from 'next-auth/react'
import { SubmissionStatus } from '@/types'
import { FadeIn } from '@/components/shared/FadeIn'
import { cn } from '@workspace/ui/lib/utils'

interface SubmissionDetailProps {
  submissionId: string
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

const statusConfig = {
  [SubmissionStatus.PENDING]: { label: 'Pending', variant: 'outline' as const, color: 'bg-yellow-500/10 text-yellow-600' },
  [SubmissionStatus.IN_REVIEW]: { label: 'In Review', variant: 'default' as const, color: 'bg-blue-500/10 text-blue-600' },
  [SubmissionStatus.REVIEWED]: { label: 'Reviewed', variant: 'secondary' as const, color: 'bg-green-500/10 text-green-600' },
  [SubmissionStatus.ARCHIVED]: { label: 'Archived', variant: 'outline' as const, color: 'bg-gray-500/10 text-gray-600' },
}

export function SubmissionDetail({ submissionId }: SubmissionDetailProps) {
  const { data: session } = useSession()
  const router = useRouter()
  const submissionQuery = trpc.submission.getById.useQuery({ id: submissionId })
  const reviewsQuery = trpc.review.getBySubmission.useQuery({ submissionId })
  const utils = trpc.useUtils()
  
  const submission = submissionQuery.data
  const submissionReviews = reviewsQuery.data ?? []
  const isAuthor = submission?.authorId === session?.user?.id

  // Delete state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [shareSuccess, setShareSuccess] = useState(false)
  const [codeTab, setCodeTab] = useState<'code' | 'diff'>('code')

  const deleteMutation = trpc.submission.delete.useMutation({
    onSuccess: () => {
      router.push('/submissions')
    },
  })

  function handleShare() {
    const url = `${window.location.origin}/submissions/${submissionId}`
    navigator.clipboard.writeText(url).then(() => {
      setShareSuccess(true)
      setTimeout(() => setShareSuccess(false), 2000)
    })
  }

  function handleDelete() {
    deleteMutation.mutate({ id: submissionId })
  }

  if (submissionQuery.isLoading) {
    return (
      <FadeIn>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Loading submission...</p>
        </div>
      </FadeIn>
    )
  }

  if (submissionQuery.error) {
    return (
      <FadeIn>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Unable to load submission.</p>
          <Button variant="outline" className="mt-4" asChild>
            <Link href="/submissions">Back to Submissions</Link>
          </Button>
        </div>
      </FadeIn>
    )
  }

  if (!submission) {
    return (
      <FadeIn>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Submission not found</p>
          <Button variant="outline" className="mt-4" asChild>
            <Link href="/submissions">Back to Submissions</Link>
          </Button>
        </div>
      </FadeIn>
    )
  }

  const status = statusConfig[submission.status]
  const hasRevisedCode = !!submission.revisedCode

  return (
    <div className="space-y-6">
      <FadeIn>
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/submissions">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="flex-1">
            <h1 className="text-3xl font-heading font-bold">{submission.title}</h1>
            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                <span>{formatRelativeTime(submission.createdAt)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Code className="h-4 w-4" />
                <span>{submission.language}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <MessageSquare className="h-4 w-4" />
                <span>{submissionReviews.length} reviews</span>
              </div>
            </div>
          </div>
          <Badge variant={status.variant} className={cn('text-sm', status.color)}>
            {status.label}
          </Badge>
        </div>
      </FadeIn>

      <div className="grid gap-6 lg:grid-cols-3">
        <FadeIn delay={0.1}>
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Description</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{submission.description}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Code</CardTitle>
                  <div className="flex items-center gap-2">
                    {hasRevisedCode && (
                      <Tabs value={codeTab} onValueChange={(v: any) => setCodeTab(v)}>
                        <TabsList className="h-8">
                          <TabsTrigger value="code" className="text-xs px-3 h-7">Code</TabsTrigger>
                          <TabsTrigger value="diff" className="text-xs px-3 h-7">Diff View</TabsTrigger>
                        </TabsList>
                      </Tabs>
                    )}
                    {submission.githubUrl && (
                      <Button variant="outline" size="sm" asChild>
                        <a href={submission.githubUrl} target="_blank" rel="noopener noreferrer">
                          View on GitHub
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {codeTab === 'code' || !hasRevisedCode ? (
                  <CodeViewer code={submission.code} language={submission.language} />
                ) : (
                  <CodeDiffViewer
                    originalCode={submission.code}
                    modifiedCode={submission.revisedCode!}
                    language={submission.language}
                  />
                )}
              </CardContent>
            </Card>

            {hasRevisedCode && codeTab === 'code' && (
              <Card>
                <CardHeader>
                  <CardTitle>Revised Code</CardTitle>
                </CardHeader>
                <CardContent>
                  <CodeViewer code={submission.revisedCode!} language={submission.language} />
                </CardContent>
              </Card>
            )}

            {submissionReviews.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Reviews ({submissionReviews.length})</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {submissionReviews.map((review, index) => (
                    <motion.div
                      key={review.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="border rounded-lg p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {review.reviewer && (
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={review.reviewer.avatar} />
                              <AvatarFallback>{review.reviewer.name[0]}</AvatarFallback>
                            </Avatar>
                          )}
                          <div>
                            <p className="font-medium text-sm">{review.reviewer?.name || 'Unknown'}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatRelativeTime(review.createdAt)}
                            </p>
                          </div>
                        </div>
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
                      <p className="text-sm">{review.overallFeedback}</p>
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/reviews/${review.id}`}>View Full Review</Link>
                      </Button>
                    </motion.div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </FadeIn>

        <FadeIn delay={0.2}>
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Author</CardTitle>
              </CardHeader>
              <CardContent>
                {submission.author && (
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={submission.author.avatar} />
                      <AvatarFallback>{submission.author.name[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{submission.author.name}</p>
                      {submission.author.githubUsername && (
                        <p className="text-xs text-muted-foreground">
                          @{submission.author.githubUsername}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {!isAuthor && (
              <Card>
                <CardHeader>
                  <CardTitle>Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button className="w-full" asChild>
                    <Link href={`/reviews/new/${submissionId}`}>Write Review</Link>
                  </Button>
                  <Button variant="outline" className="w-full" onClick={handleShare}>
                    <Share2 className="mr-2 h-4 w-4" />
                    {shareSuccess ? 'Link Copied!' : 'Share'}
                  </Button>
                </CardContent>
              </Card>
            )}

            {isAuthor && (
              <Card>
                <CardHeader>
                  <CardTitle>Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button variant="outline" className="w-full" asChild>
                    <Link href={`/submissions/${submissionId}/edit`}>
                      <Pencil className="mr-2 h-4 w-4" />
                      Edit Submission
                    </Link>
                  </Button>
                  <Button variant="outline" className="w-full" asChild>
                    <Link href={`/reviews/new/${submissionId}`}>Request Review</Link>
                  </Button>
                  <Button variant="outline" className="w-full" onClick={handleShare}>
                    <Share2 className="mr-2 h-4 w-4" />
                    {shareSuccess ? 'Link Copied!' : 'Share'}
                  </Button>

                  {/* Delete Button */}
                  {!showDeleteConfirm ? (
                    <Button
                      variant="destructive"
                      className="w-full"
                      onClick={() => setShowDeleteConfirm(true)}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete Submission
                    </Button>
                  ) : (
                    <div className="space-y-2 border rounded-lg p-3">
                      <p className="text-sm text-muted-foreground">
                        Are you sure? This cannot be undone.
                      </p>
                      <div className="flex gap-2">
                        <Button
                          variant="destructive"
                          size="sm"
                          className="flex-1"
                          onClick={handleDelete}
                          disabled={deleteMutation.isPending}
                        >
                          {deleteMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Confirm Delete
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="flex-1"
                          onClick={() => setShowDeleteConfirm(false)}
                          disabled={deleteMutation.isPending}
                        >
                          Cancel
                        </Button>
                      </div>
                      {deleteMutation.error && (
                        <p className="text-xs text-red-500 flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          {deleteMutation.error.message}
                        </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </FadeIn>
      </div>
    </div>
  )
}
