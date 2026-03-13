'use client'

import { Badge } from '@workspace/ui/components/badge'
import { MessageSquare, Code, Star, Trophy } from 'lucide-react'

interface Activity {
  id: string
  type: 'review' | 'submission' | 'points' | 'rank'
  title: string
  description: string
  timestamp: string
  points?: number
}

interface ActivityFeedProps {
  activities: Activity[]
}

const activityIcons = {
  review: MessageSquare,
  submission: Code,
  points: Star,
  rank: Trophy,
}

const activityColors = {
  review: 'text-blue-600',
  submission: 'text-green-600',
  points: 'text-yellow-600',
  rank: 'text-purple-600',
}

export function ActivityFeed({ activities }: ActivityFeedProps) {
  return (
    <div className="space-y-4">
      {activities.map((activity) => {
        const Icon = activityIcons[activity.type]
        const colorClass = activityColors[activity.type]

        return (
          <div key={activity.id} className="flex gap-4 rounded-lg border p-4">
            <div className={`flex-shrink-0 ${colorClass}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-medium">{activity.title}</h4>
                  <p className="text-sm text-muted-foreground">
                    {activity.description}
                  </p>
                </div>
                {activity.points && (
                  <Badge variant="secondary" className="font-handwritten">
                    +{activity.points} pts
                  </Badge>
                )}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {activity.timestamp}
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}

