'use client'

import { Badge } from '@workspace/ui/components/badge'
import { Star } from 'lucide-react'
import { cn } from '@workspace/ui/lib/utils'

interface PointsBadgeProps {
  points: number
  className?: string
  showIcon?: boolean
}

export function PointsBadge({ points, className, showIcon = true }: PointsBadgeProps) {
  return (
    <Badge
      variant="secondary"
      className={cn('font-handwritten text-base', className)}
    >
      {showIcon && <Star className="mr-1 h-4 w-4 fill-primary text-primary" />}
      {points.toLocaleString()} pts
    </Badge>
  )
}

