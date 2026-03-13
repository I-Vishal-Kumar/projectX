'use client'

import { useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { trpc } from '@/lib/trpc'
import { useSession } from 'next-auth/react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { TrendingUp } from 'lucide-react'

export function PerformanceChart() {
  const { data: session } = useSession()

  const transactionsQuery = trpc.points.getTransactions.useQuery(
    { limit: 100 },
    { enabled: !!session?.user }
  )

  // Group transactions by day and compute cumulative points
  const chartData = useMemo(() => {
    const transactions = transactionsQuery.data ?? []
    if (transactions.length === 0) return []

    // Helper: extract YYYY-MM-DD in local timezone (avoids UTC shift issues)
    const toLocalDateKey = (d: Date) => {
      const year = d.getFullYear()
      const month = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${year}-${month}-${day}`
    }

    // Get last 28 days in local timezone
    const now = new Date()
    const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 27)

    // Create a map of day -> points earned
    const dayMap = new Map<string, number>()
    for (let i = 0; i < 28; i++) {
      const d = new Date(startDate)
      d.setDate(d.getDate() + i)
      dayMap.set(toLocalDateKey(d), 0)
    }

    // Aggregate transaction amounts into each day
    for (const tx of transactions) {
      const dateKey = toLocalDateKey(new Date(tx.createdAt))
      if (dayMap.has(dateKey)) {
        dayMap.set(dateKey, (dayMap.get(dateKey) ?? 0) + (tx.amount ?? 0))
      }
    }

    // Convert to chart data with cumulative sum
    let cumulative = 0
    return Array.from(dayMap.entries()).map(([date, points]) => {
      cumulative += points
      const [y, m, d] = date.split('-').map(Number)
      const dateObj = new Date(y, m - 1, d)
      return {
        date: dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        points,
        cumulative,
      }
    })
  }, [transactionsQuery.data])

  const totalPointsThisMonth = chartData.reduce((sum, d) => sum + d.points, 0)

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base font-medium">Performance</CardTitle>
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <TrendingUp className="h-4 w-4 text-green-500" />
          <span className="font-medium text-foreground">{totalPointsThisMonth}</span>
          <span>pts this month</span>
        </div>
      </CardHeader>
      <CardContent>
        {transactionsQuery.isLoading ? (
          <div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm">
            Loading chart...
          </div>
        ) : chartData.length === 0 ? (
          <div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm">
            No activity data yet
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
              <defs>
                <linearGradient id="pointsGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--foreground)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--foreground)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                stroke="var(--muted-foreground)"
                tickLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                stroke="var(--muted-foreground)"
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--popover)',
                  border: '1px solid var(--border)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: 'var(--popover-foreground)',
                }}
                labelStyle={{ fontWeight: 600, marginBottom: 4 }}
              />
              <Area
                type="monotone"
                dataKey="cumulative"
                name="Total Points"
                stroke="var(--foreground)"
                fill="url(#pointsGradient)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}
