'use client'

import { Card, CardContent, CardFooter, CardHeader } from '@workspace/ui/components/card'
import { Badge } from '@workspace/ui/components/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@workspace/ui/components/avatar'
import { Switch } from '@workspace/ui/components/switch'
import { Label } from '@workspace/ui/components/label'
import { Clock, MessageSquare } from 'lucide-react'
import Link from 'next/link'

interface SubmissionCardProps {
  id: string
  title: string
  description: string
  author: {
    name: string
    avatar?: string
  }
  language: string
  status: string
  reviewCount: number
  createdAt: string
  reviewers?: Array<{
    name: string
    avatar?: string
  }>
}

export function SubmissionCard({
  id,
  title,
  description,
  author,
  language,
  status,
  reviewCount,
  createdAt,
  reviewers = [],
}: SubmissionCardProps) {
  return (
    <Link href={`/submissions/${id}`}>
      <Card className="hover:border-primary transition-colors cursor-pointer">
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <Avatar className="h-6 w-6">
                  <AvatarImage src={author.avatar} alt={author.name} />
                  <AvatarFallback>{author.name[0]}</AvatarFallback>
                </Avatar>
                <span className="text-sm text-muted-foreground">{author.name}</span>
                <span className="text-xs text-muted-foreground">•</span>
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {createdAt}
                </span>
              </div>
              <h3 className="text-lg font-heading font-semibold">{title}</h3>
            </div>
            <Badge variant="secondary">{language}</Badge>
          </div>
        </CardHeader>
        
        <CardContent>
          <p className="text-sm text-muted-foreground line-clamp-2">
            {description}
          </p>
        </CardContent>

        <CardFooter className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <MessageSquare className="h-4 w-4" />
              <span>{reviewCount} reviews</span>
            </div>
            
            {reviewers.length > 0 && (
              <div className="flex -space-x-2">
                {reviewers.slice(0, 3).map((reviewer, i) => (
                  <Avatar key={i} className="h-6 w-6 border-2 border-background">
                    <AvatarImage src={reviewer.avatar} alt={reviewer.name} />
                    <AvatarFallback>{reviewer.name[0]}</AvatarFallback>
                  </Avatar>
                ))}
                {reviewers.length > 3 && (
                  <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-background bg-muted text-xs">
                    +{reviewers.length - 3}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Label htmlFor={`active-${id}`} className="text-xs">
              Active Reviews
            </Label>
            <Switch
              id={`active-${id}`}
              checked={status === 'in_review'}
              onClick={(e) => e.preventDefault()}
            />
          </div>
        </CardFooter>
      </Card>
    </Link>
  )
}

