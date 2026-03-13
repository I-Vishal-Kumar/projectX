'use client'

import { Avatar, AvatarFallback, AvatarImage } from '@workspace/ui/components/avatar'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@workspace/ui/components/tooltip'

interface Reviewer {
  name: string
  avatar?: string
}

interface ReviewerAvatarsProps {
  reviewers: Reviewer[]
  max?: number
}

export function ReviewerAvatars({ reviewers, max = 5 }: ReviewerAvatarsProps) {
  const displayReviewers = reviewers.slice(0, max)
  const remainingCount = reviewers.length - max

  return (
    <TooltipProvider>
      <div className="flex -space-x-2">
        {displayReviewers.map((reviewer, index) => (
          <Tooltip key={index}>
            <TooltipTrigger>
              <Avatar className="h-8 w-8 border-2 border-background">
                <AvatarImage src={reviewer.avatar} alt={reviewer.name} />
                <AvatarFallback>{reviewer.name[0]}</AvatarFallback>
              </Avatar>
            </TooltipTrigger>
            <TooltipContent>
              <p>{reviewer.name}</p>
            </TooltipContent>
          </Tooltip>
        ))}
        {remainingCount > 0 && (
          <Tooltip>
            <TooltipTrigger>
              <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-background bg-muted text-xs font-medium">
                +{remainingCount}
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p>{remainingCount} more reviewers</p>
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </TooltipProvider>
  )
}

