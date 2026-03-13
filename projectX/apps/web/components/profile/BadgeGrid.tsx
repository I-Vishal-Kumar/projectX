'use client'

import { Card, CardContent } from '@workspace/ui/components/card'
import { Trophy, Star, Zap, Target, Award, Crown } from 'lucide-react'
import { cn } from '@workspace/ui/lib/utils'

interface Badge {
  id: string
  name: string
  description: string
  icon: 'trophy' | 'star' | 'zap' | 'target' | 'award' | 'crown'
  earned: boolean
  earnedAt?: string
}

interface BadgeGridProps {
  badges: Badge[]
}

const badgeIcons = {
  trophy: Trophy,
  star: Star,
  zap: Zap,
  target: Target,
  award: Award,
  crown: Crown,
}

export function BadgeGrid({ badges }: BadgeGridProps) {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {badges.map((badge) => {
        const Icon = badgeIcons[badge.icon]

        return (
          <Card
            key={badge.id}
            className={cn(
              'transition-all hover:scale-105',
              badge.earned
                ? 'border-primary bg-primary/5'
                : 'opacity-50 grayscale'
            )}
          >
            <CardContent className="flex flex-col items-center gap-2 p-6 text-center">
              <div
                className={cn(
                  'flex h-16 w-16 items-center justify-center rounded-full',
                  badge.earned
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground'
                )}
              >
                <Icon className="h-8 w-8" />
              </div>
              <h3 className="font-heading font-semibold">{badge.name}</h3>
              <p className="text-xs text-muted-foreground">
                {badge.description}
              </p>
              {badge.earned && badge.earnedAt && (
                <p className="text-xs text-primary">Earned {badge.earnedAt}</p>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

