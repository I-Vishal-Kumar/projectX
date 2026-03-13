'use client'

import { motion } from 'motion/react'
import { Lock, CheckCircle2 } from 'lucide-react'
import { Card, CardContent } from '@workspace/ui/components/card'
import { Badge } from '@workspace/ui/components/badge'
// Simple progress bar component
function Progress({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn('w-full bg-muted rounded-full h-2 overflow-hidden', className)}>
      <motion.div
        className="h-full bg-primary rounded-full"
        initial={{ width: 0 }}
        animate={{ width: `${value}%` }}
        transition={{ duration: 0.5, delay: 0.2 }}
      />
    </div>
  )
}
import { trpc } from '@/lib/trpc'
import { FadeIn } from '@/components/shared/FadeIn'
import { cn } from '@workspace/ui/lib/utils'
import { useSession } from 'next-auth/react'

const rarityColors = {
  common: 'bg-gray-500/10 text-gray-600 dark:text-gray-400 border-gray-500/20',
  rare: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  epic: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
  legendary: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20',
}

interface AchievementsGridProps {
  userId?: string
}

export function AchievementsGrid({ userId }: AchievementsGridProps = {}) {
  const { data: session } = useSession()
  const achievementsQuery = trpc.achievement.getAllAchievements.useQuery()
  const userAchievementsQuery = trpc.achievement.getUnlockedAchievements.useQuery(
    { userId },
    { enabled: !!session?.user }
  )

  const achievements = achievementsQuery.data ?? []
  const userAchievements = userAchievementsQuery.data ?? []
  const unlockedIds = new Set(userAchievements.map((ua) => ua.achievementId))

  return (
    <div className="space-y-6">
      <FadeIn>
        <div>
          <h1 className="text-3xl font-heading font-bold">Achievements</h1>
          <p className="text-muted-foreground mt-1">
            Unlock achievements by completing reviews and improving your code
          </p>
        </div>
      </FadeIn>

      <FadeIn delay={0.1}>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {achievements.map((achievement, index) => {
            const isUnlocked = unlockedIds.has(achievement.id)
            const achievementProgress = undefined

            return (
              <motion.div
                key={achievement.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05, duration: 0.3 }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
              >
                <Card
                  className={cn(
                    'h-full transition-all duration-200',
                    isUnlocked
                      ? 'border-2 border-primary/50 hover:border-primary'
                      : 'opacity-75 hover:opacity-100'
                  )}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="text-4xl">{achievement.icon}</div>
                      <div className="flex-1 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-heading font-semibold">{achievement.name}</h3>
                            <p className="text-sm text-muted-foreground mt-1">
                              {achievement.description}
                            </p>
                          </div>
                          {isUnlocked ? (
                            <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
                          ) : (
                            <Lock className="h-5 w-5 text-muted-foreground shrink-0" />
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className={cn('text-xs', rarityColors[achievement.rarity])}
                          >
                            {achievement.rarity}
                          </Badge>
                          <Badge variant="secondary" className="text-xs">
                            +{achievement.pointsReward} pts
                          </Badge>
                        </div>

                        {!isUnlocked && achievementProgress !== undefined && (
                          <div className="space-y-1 pt-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-muted-foreground">Progress</span>
                              <span className="font-medium">{achievementProgress}%</span>
                            </div>
                            <Progress value={achievementProgress} className="h-2" />
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </div>
      </FadeIn>
    </div>
  )
}
