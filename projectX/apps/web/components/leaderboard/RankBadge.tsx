'use client'

import { Trophy, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { cn } from '@workspace/ui/lib/utils'

interface RankBadgeProps {
  rank: number
  trend?: 'up' | 'down' | 'same'
  trendValue?: number
}

export function RankBadge({ rank, trend, trendValue }: RankBadgeProps) {
  const isTopThree = rank <= 3

  return (
    <div className="flex items-center gap-2">
      <div
        className={cn(
          'flex h-10 w-10 items-center justify-center rounded-full font-bold',
          isTopThree
            ? rank === 1
              ? 'bg-yellow-500 text-yellow-950'
              : rank === 2
              ? 'bg-gray-400 text-gray-900'
              : 'bg-orange-600 text-orange-50'
            : 'bg-muted text-muted-foreground'
        )}
      >
        {isTopThree ? <Trophy className="h-5 w-5" /> : rank}
      </div>
      
      {trend && trendValue !== undefined && (
        <div className="flex items-center gap-1 text-xs">
          {trend === 'up' && (
            <>
              <TrendingUp className="h-3 w-3 text-green-600" />
              <span className="text-green-600">+{trendValue}</span>
            </>
          )}
          {trend === 'down' && (
            <>
              <TrendingDown className="h-3 w-3 text-red-600" />
              <span className="text-red-600">-{trendValue}</span>
            </>
          )}
          {trend === 'same' && (
            <>
              <Minus className="h-3 w-3 text-muted-foreground" />
              <span className="text-muted-foreground">0</span>
            </>
          )}
        </div>
      )}
    </div>
  )
}

