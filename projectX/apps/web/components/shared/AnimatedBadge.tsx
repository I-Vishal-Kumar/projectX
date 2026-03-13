'use client'

import { motion } from 'motion/react'
import { Badge } from '@workspace/ui/components/badge'
import { cn } from '@workspace/ui/lib/utils'

interface AnimatedBadgeProps {
  children: React.ReactNode
  variant?: 'default' | 'secondary' | 'destructive' | 'outline'
  className?: string
  delay?: number
}

export function AnimatedBadge({ children, variant = 'default', className, delay = 0 }: AnimatedBadgeProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2, delay, type: 'spring', stiffness: 200 }}
      whileHover={{ scale: 1.05 }}
    >
      <Badge variant={variant} className={cn(className)}>
        {children}
      </Badge>
    </motion.div>
  )
}
