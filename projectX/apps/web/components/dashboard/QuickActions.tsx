'use client'

import { motion } from 'motion/react'
import { Plus, Search, FileText, TrendingUp } from 'lucide-react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { Button } from '@workspace/ui/components/button'

const actions = [
  {
    title: 'New Submission',
    description: 'Submit code for review',
    icon: Plus,
    href: '/submissions/new',
    color: 'bg-primary/10 text-primary',
  },
  {
    title: 'Browse Reviews',
    description: 'Find reviews to complete',
    icon: Search,
    href: '/review-queue',
    color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  },
  {
    title: 'My Submissions',
    description: 'View your submissions',
    icon: FileText,
    href: '/submissions',
    color: 'bg-green-500/10 text-green-600 dark:text-green-400',
  },
  {
    title: 'Leaderboard',
    description: 'Check rankings',
    icon: TrendingUp,
    href: '/leaderboard',
    color: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400',
  },
]

export function QuickActions() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
        <CardDescription>Get started quickly</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {actions.map((action, index) => {
            const Icon = action.icon
            return (
              <motion.div
                key={action.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1, duration: 0.3 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Link href={action.href}>
                  <Button
                    variant="outline"
                    className="w-full h-auto p-4 flex flex-col items-start gap-2 hover:bg-muted/50 transition-colors"
                  >
                    <div className={`rounded-lg p-2 ${action.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="text-left">
                      <p className="font-medium text-sm">{action.title}</p>
                      <p className="text-xs text-muted-foreground">{action.description}</p>
                    </div>
                  </Button>
                </Link>
              </motion.div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
