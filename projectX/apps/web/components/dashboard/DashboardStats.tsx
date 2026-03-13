'use client'

import { StatCard } from '@/components/shared/StatCard'
import { trpc } from '@/lib/trpc'
import { useSession } from 'next-auth/react'
import { FileCode, MessageSquare, Star, CheckCircle, TrendingUp } from 'lucide-react'

const statConfig = [
  { key: 'totalSubmissions', title: 'Total Submissions', icon: FileCode },
  { key: 'totalReviews', title: 'Total Reviews', icon: MessageSquare },
  { key: 'averageRating', title: 'Avg Rating', icon: Star },
  { key: 'acceptanceRate', title: 'Acceptance Rate', icon: CheckCircle },
  { key: 'totalPoints', title: 'Total Points', icon: TrendingUp },
] as const

type StatKey = (typeof statConfig)[number]['key']

export function DashboardStats() {
  const { data: session } = useSession()
  const statsQuery = trpc.user.getStats.useQuery({}, { enabled: !!session?.user })
  const stats = statsQuery.data

  if (statsQuery.isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        {statConfig.map(({ key, title, icon }, index) => (
          <StatCard key={key} title={title} value="..." icon={icon} delay={index * 0.05} />
        ))}
      </div>
    )
  }

  if (!stats) {
    return <p>No Stats available</p>
  }

  const formatValue = (key: StatKey, value: number) => {
    if (key === 'averageRating') return value.toFixed(1)
    if (key === 'acceptanceRate') return `${value}%`
    return value
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
      {statConfig.map(({ key, title, icon }, index) => (
        <StatCard
          key={key}
          title={title}
          value={formatValue(key, stats[key])}
          icon={icon}
          delay={index * 0.05}
        />
      ))}
    </div>
  )
}
