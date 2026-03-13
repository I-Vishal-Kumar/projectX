'use client'

import { DashboardStats } from '@/components/dashboard/DashboardStats'
import { RecentActivity } from '@/components/dashboard/RecentActivity'
import { QuickActions } from '@/components/dashboard/QuickActions'
import { PerformanceChart } from '@/components/dashboard/PerformanceChart'
import { ActivityHeatmap } from '@/components/dashboard/ActivityHeatmap'
import { FadeIn } from '@/components/shared/FadeIn'

export default function DashboardPage() {
  return (
    <div className="space-y-6 p-6">
      <FadeIn>
        <div className="space-y-2">
          <h1 className="text-3xl font-heading font-bold">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back! Here's what's happening with your code reviews.
          </p>
        </div>
      </FadeIn>

      <FadeIn delay={0.1}>
        <DashboardStats />
      </FadeIn>

      <div className="grid gap-6 md:grid-cols-2">
        <FadeIn delay={0.15}>
          <PerformanceChart />
        </FadeIn>
        <FadeIn delay={0.2}>
          <ActivityHeatmap />
        </FadeIn>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <FadeIn delay={0.25}>
          <RecentActivity />
        </FadeIn>
        <FadeIn delay={0.3}>
          <QuickActions />
        </FadeIn>
      </div>
    </div>
  )
}
