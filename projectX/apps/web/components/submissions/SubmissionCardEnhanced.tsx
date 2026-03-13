'use client'

import { motion } from 'motion/react'
import Link from 'next/link'
import { Clock, MessageSquare, User, Code, ArrowRight } from 'lucide-react'
import { Card, CardContent, CardFooter, CardHeader } from '@workspace/ui/components/card'
import { Badge } from '@workspace/ui/components/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@workspace/ui/components/avatar'
import { Button } from '@workspace/ui/components/button'
import type { ClientSubmission } from '@/types'
import { SubmissionStatus } from '@/types'
import { cn } from '@workspace/ui/lib/utils'

interface SubmissionCardEnhancedProps {
  submission: ClientSubmission
  index?: number
}

const statusConfig = {
  [SubmissionStatus.PENDING]: { label: 'Pending', variant: 'outline' as const, color: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400' },
  [SubmissionStatus.IN_REVIEW]: { label: 'In Review', variant: 'default' as const, color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400' },
  [SubmissionStatus.REVIEWED]: { label: 'Reviewed', variant: 'secondary' as const, color: 'bg-green-500/10 text-green-600 dark:text-green-400' },
  [SubmissionStatus.ARCHIVED]: { label: 'Archived', variant: 'outline' as const, color: 'bg-gray-500/10 text-gray-600 dark:text-gray-400' },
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

export function SubmissionCardEnhanced({ submission, index = 0 }: SubmissionCardEnhancedProps) {
  const status = statusConfig[submission.status]
  const author = submission.author

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
    >
      <Card className="h-full flex flex-col transition-shadow duration-200 hover:shadow-lg">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <Link href={`/submissions/${submission.id}`}>
                <h3 className="font-heading font-semibold text-lg mb-1 line-clamp-1 hover:text-primary transition-colors">
                  {submission.title}
                </h3>
              </Link>
              <p className="text-sm text-muted-foreground line-clamp-2">
                {submission.description}
              </p>
            </div>
            <Badge variant={status.variant} className={cn('shrink-0', status.color)}>
              {status.label}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="flex-1 space-y-3">
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Code className="h-3.5 w-3.5" />
              <span className="font-medium">{submission.language}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              <span>{formatRelativeTime(submission.createdAt)}</span>
            </div>
          </div>

          {author && (
            <div className="flex items-center gap-2 pt-2 border-t">
              <Avatar className="h-6 w-6">
                <AvatarImage src={author.avatar} alt={author.name} />
                <AvatarFallback>{author.name[0]}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{author.name}</p>
                {author.githubUsername && (
                  <p className="text-xs text-muted-foreground">@{author.githubUsername}</p>
                )}
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="pt-0">
          <Button variant="ghost" className="w-full group" asChild>
            <Link href={`/submissions/${submission.id}`}>
              View Details
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  )
}
