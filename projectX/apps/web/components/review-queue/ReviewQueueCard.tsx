'use client'

import { motion } from 'motion/react'
import { Clock, Trophy, Code, ArrowRight, Zap } from 'lucide-react'
import Link from 'next/link'
import { Card, CardContent, CardFooter, CardHeader } from '@workspace/ui/components/card'
import { Badge } from '@workspace/ui/components/badge'
import { Button } from '@workspace/ui/components/button'
import type { ReviewQueueItem } from '@/types'
import { cn } from '@workspace/ui/lib/utils'
import { trpc } from '@/lib/trpc'
import { useSession } from 'next-auth/react'

interface ReviewQueueCardProps {
  item: ReviewQueueItem
  index?: number
}

const difficultyColors = {
  beginner: 'bg-green-500/10 text-green-600 dark:text-green-400',
  intermediate: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400',
  advanced: 'bg-red-500/10 text-red-600 dark:text-red-400',
}

const priorityColors = {
  low: 'bg-gray-500/10 text-gray-600 dark:text-gray-400',
  medium: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  high: 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
}

export function ReviewQueueCard({ item, index = 0 }: ReviewQueueCardProps) {
  const { data: session } = useSession()
  const utils = trpc.useUtils()
  const claimMutation = trpc.reviewQueue.claim.useMutation({
    onSuccess: () => {
      utils.reviewQueue.listAvailable.invalidate()
      utils.reviewQueue.getMyClaimed.invalidate()
    },
  })
  const submission = item.submission

  const handleClaim = (e: React.MouseEvent) => {
    e.preventDefault()
    claimMutation.mutate({ queueId: item.id })
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
    >
      <Card className="h-full flex flex-col transition-shadow duration-200 hover:shadow-lg border-2 hover:border-primary/50">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              {submission && (
                <Link href={`/submissions/${submission.id}`}>
                  <h3 className="font-heading font-semibold text-lg mb-1 line-clamp-1 hover:text-primary transition-colors">
                    {submission.title}
                  </h3>
                </Link>
              )}
              <div className="flex items-center gap-2 flex-wrap mt-2">
                <Badge variant="outline" className={cn('text-xs', difficultyColors[item.difficulty])}>
                  {item.difficulty}
                </Badge>
                <Badge variant="outline" className={cn('text-xs', priorityColors[item.priority])}>
                  {item.priority} priority
                </Badge>
                {submission && (
                  <Badge variant="outline" className="text-xs">
                    <Code className="h-3 w-3 mr-1" />
                    {submission.language}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex-1 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Trophy className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
              <span className="font-semibold text-foreground">{item.pointsReward} points</span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>~{item.estimatedTimeMinutes} min</span>
            </div>
          </div>

          {item.requiredSkills.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Required skills:</p>
              <div className="flex flex-wrap gap-1">
                {item.requiredSkills.slice(0, 3).map((skill) => (
                  <Badge key={skill} variant="secondary" className="text-xs">
                    {skill}
                  </Badge>
                ))}
                {item.requiredSkills.length > 3 && (
                  <Badge variant="secondary" className="text-xs">
                    +{item.requiredSkills.length - 3}
                  </Badge>
                )}
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="pt-0 gap-2">
          {item.status === 'open' ? (
            <Button
              className="flex-1 group"
              onClick={handleClaim}
              disabled={!session?.user || claimMutation.isPending}
            >
              <Zap className="mr-2 h-4 w-4" />
              {claimMutation.isPending ? 'Claiming...' : 'Claim Review'}
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          ) : (
            <Button variant="outline" className="flex-1" disabled>
              {item.status === 'claimed' ? 'Claimed' : item.status === 'in_progress' ? 'In Progress' : item.status}
            </Button>
          )}
        </CardFooter>
      </Card>
    </motion.div>
  )
}
