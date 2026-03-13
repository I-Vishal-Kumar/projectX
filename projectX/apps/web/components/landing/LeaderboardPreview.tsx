'use client'

import { motion } from 'motion/react'
import { Trophy, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { Avatar, AvatarFallback } from '@workspace/ui/components/avatar'
import { Button } from '@workspace/ui/components/button'
import { cn } from '@workspace/ui/lib/utils'
import { ModernSection } from './ModernSection'

const topReviewers = [
  { name: 'Alex Kim', initials: 'AK', score: 2840 },
  { name: 'Jordan Patel', initials: 'JP', score: 2615 },
  { name: 'Taylor Wu', initials: 'TW', score: 2390 },
  { name: 'Morgan Lee', initials: 'ML', score: 2180 },
  { name: 'Casey Nguyen', initials: 'CN', score: 1950 },
]

const rankColors = [
  'text-yellow-500',
  'text-gray-400',
  'text-orange-600',
  'text-muted-foreground',
  'text-muted-foreground',
]

export function LeaderboardPreview() {
  return (
    <ModernSection className="bg-muted/30 py-32 relative z-10">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left: Text */}
          <motion.div
            className="space-y-6"
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl md:text-5xl font-heading font-bold tracking-tight">
              Climb the ranks
            </h2>
            <p className="text-xl text-muted-foreground">
              Compete with developers worldwide. The more quality reviews you provide, the higher you climb on the leaderboard.
            </p>
            <Link href="/leaderboard">
              <Button size="lg" variant="outline" className="group">
                View Full Leaderboard
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
          </motion.div>

          {/* Right: Leaderboard card */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Trophy className="h-5 w-5 text-yellow-500" />
                  Top Reviewers This Week
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                {topReviewers.map((reviewer, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: 20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.3 + index * 0.08, duration: 0.4 }}
                    className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <span className={cn('text-sm font-bold w-6 text-center', rankColors[index])}>
                      {index < 3 ? (
                        <Trophy className={cn('h-4 w-4 mx-auto', rankColors[index])} />
                      ) : (
                        `#${index + 1}`
                      )}
                    </span>
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="text-xs bg-primary/10 text-primary">
                        {reviewer.initials}
                      </AvatarFallback>
                    </Avatar>
                    <span className="flex-1 font-medium text-sm">{reviewer.name}</span>
                    <span className="text-sm font-semibold tabular-nums">
                      {reviewer.score.toLocaleString()}
                    </span>
                  </motion.div>
                ))}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </ModernSection>
  )
}
