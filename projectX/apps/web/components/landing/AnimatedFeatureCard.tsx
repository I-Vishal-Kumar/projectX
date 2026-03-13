'use client'

import { motion } from 'motion/react'
import { Card, CardDescription, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { Code, Trophy, Users, Zap, GitBranch, Star, type LucideIcon } from 'lucide-react'

const iconMap: Record<string, LucideIcon> = {
  Zap,
  GitBranch,
  Trophy,
  Star,
  Users,
  Code,
}

interface AnimatedFeatureCardProps {
  iconName: string
  title: string
  description: string
  index: number
}

export function AnimatedFeatureCard({ iconName, title, description, index }: AnimatedFeatureCardProps) {
  const Icon = iconMap[iconName] || Code

  return (
    <Card className="opacity-0 cursor-pointer transition-shadow hover:shadow-lg">
      <CardHeader>
        <motion.div 
          initial={{ opacity: 0, scale: 0 }}
          whileInView={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0 }}
          whileHover={{ scale: 1.05 }}
          transition={{ duration: 0.6, delay: index * 0.1,  ease: [0.22, 1, 0.36, 1] }}
        className="inline-block">
          <Icon className="h-10 w-10 text-primary mb-2" />
        </motion.div>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
    </Card>
  )
}

