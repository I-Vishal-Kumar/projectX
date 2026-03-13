'use client'

import { motion, Variants } from 'motion/react'
import { Code, Trophy, Users, Zap, GitBranch, Star, type LucideIcon } from 'lucide-react'

const iconMap: Record<string, LucideIcon> = {
  Zap,
  GitBranch,
  Trophy,
  Star,
  Users,
  Code,
}

interface ModernFeatureCardProps {
  iconName: string
  title: string
  description: string
  index: number
}

export function ModernFeatureCard({ iconName, title, description, index }: ModernFeatureCardProps) {
  const Icon = iconMap[iconName] || Code

  const cardVariants: Variants = {
    hidden: {
      opacity: 0,
      y: 30,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        delay: index * 0.1,
        ease: [0.16, 1, 0.3, 1],
      },
    },
  }

  return (
    <motion.div
      className="group relative p-8 rounded-2xl border bg-card/50 backdrop-blur-sm transition-all hover:border-primary/50 hover:shadow-lg"
      variants={cardVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-50px' }}
      whileHover={{ y: -4, scale: 1.01, transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } }}
    >
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

      <div className="relative z-10">
        <div className="mb-4 inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary/10 text-primary">
          <Icon className="h-6 w-6" />
        </div>

        <h3 className="text-xl font-heading font-semibold mb-2">{title}</h3>
        <p className="text-muted-foreground leading-relaxed">{description}</p>
      </div>
    </motion.div>
  )
}
