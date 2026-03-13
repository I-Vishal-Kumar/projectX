'use client'

import { useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@workspace/ui/components/tooltip'
import { trpc } from '@/lib/trpc'
import { useSession } from 'next-auth/react'
import { cn } from '@workspace/ui/lib/utils'
import { Activity } from 'lucide-react'

export function ActivityHeatmap() {
  const { data: session } = useSession()
 
  // Fetch a large set of activity items (last ~12 weeks)
  const timelineQuery = trpc.user.getActivityTimeline.useQuery(
    { limit: 50, page: 1 },
    { enabled: !!session?.user }
  )

  // Build heatmap data for 12 weeks
  const { weeks, maxCount } = useMemo(() => {
    const items = timelineQuery.data ?? []
    const now = new Date()
    const WEEKS = 12
    const DAYS = WEEKS * 7

    // Build a day -> count map
    const dayMap = new Map<string, number>()
    const startDate = new Date(now)
    startDate.setDate(startDate.getDate() - DAYS + 1)
    startDate.setHours(0, 0, 0, 0)

    for (let i = 0; i < DAYS; i++) {
      const d = new Date(startDate)
      d.setDate(d.getDate() + i)
      dayMap.set(d.toISOString().slice(0, 10), 0)
    }

    for (const item of items) {
      const dateKey = new Date(item.timestamp).toISOString().slice(0, 10)
      if (dayMap.has(dateKey)) {
        dayMap.set(dateKey, (dayMap.get(dateKey) ?? 0) + 1)
      }
    }

    // Group by weeks
    const weeksArr: { date: string; count: number; dayOfWeek: number }[][] = []
    let currentWeek: { date: string; count: number; dayOfWeek: number }[] = []
    let max = 0

    const allDays = Array.from(dayMap.entries()).sort()
    for (const [date, count] of allDays) {
      const dayOfWeek = new Date(date).getDay()
      if (dayOfWeek === 0 && currentWeek.length > 0) {
        weeksArr.push(currentWeek)
        currentWeek = []
      }
      currentWeek.push({ date, count, dayOfWeek })
      if (count > max) max = count
    }
    if (currentWeek.length > 0) weeksArr.push(currentWeek)

    return { weeks: weeksArr, maxCount: max }
  }, [timelineQuery.data])

  function getIntensity(count: number): string {
    if (count === 0) return 'bg-muted'
    if (maxCount === 0) return 'bg-muted'
    const ratio = count / maxCount
    if (ratio <= 0.25) return 'bg-green-200 dark:bg-green-900'
    if (ratio <= 0.5) return 'bg-green-400 dark:bg-green-700'
    if (ratio <= 0.75) return 'bg-green-500 dark:bg-green-600'
    return 'bg-green-600 dark:bg-green-500'
  }

  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base font-medium">Activity</CardTitle>
        <Activity className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {timelineQuery.isLoading ? (
          <div className="h-[120px] flex items-center justify-center text-muted-foreground text-sm">
            Loading activity...
          </div>
        ) : (
          <TooltipProvider delayDuration={100}>
            <div className="flex gap-1">
              {/* Day labels */}
              <div className="flex flex-col gap-1 mr-1">
                {dayLabels.map((label, i) => (
                  <div key={i} className="h-3 w-6 text-[9px] text-muted-foreground leading-3 text-right">
                    {i % 2 === 1 ? label : ''}
                  </div>
                ))}
              </div>

              {/* Weeks */}
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-1">
                  {Array.from({ length: 7 }).map((_, dayIdx) => {
                    const cell = week.find((d) => d.dayOfWeek === dayIdx)
                    if (!cell) {
                      return <div key={dayIdx} className="h-3 w-3 rounded-sm" />
                    }
                    return (
                      <Tooltip key={dayIdx}>
                        <TooltipTrigger asChild>
                          <div
                            className={cn(
                              'h-3 w-3 rounded-sm transition-colors',
                              getIntensity(cell.count)
                            )}
                          />
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs">
                          <p>
                            <span className="font-medium">{cell.count}</span>{' '}
                            {cell.count === 1 ? 'activity' : 'activities'} on{' '}
                            {new Date(cell.date).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    )
                  })}
                </div>
              ))}
            </div>
          </TooltipProvider>
        )}

        {/* Legend */}
        <div className="flex items-center gap-2 mt-3 justify-end">
          <span className="text-[10px] text-muted-foreground">Less</span>
          <div className="flex gap-0.5">
            <div className="h-3 w-3 rounded-sm bg-muted" />
            <div className="h-3 w-3 rounded-sm bg-green-200 dark:bg-green-900" />
            <div className="h-3 w-3 rounded-sm bg-green-400 dark:bg-green-700" />
            <div className="h-3 w-3 rounded-sm bg-green-500 dark:bg-green-600" />
            <div className="h-3 w-3 rounded-sm bg-green-600 dark:bg-green-500" />
          </div>
          <span className="text-[10px] text-muted-foreground">More</span>
        </div>
      </CardContent>
    </Card>
  )
}
