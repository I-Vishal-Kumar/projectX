'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useInView } from 'motion/react'
import { MessageSquare, Users, Code, Star } from 'lucide-react'
import { ModernSection } from './ModernSection'

interface StatItem {
  icon: React.ReactNode
  value: number
  label: string
  suffix?: string
}

const stats: StatItem[] = [
  {
    icon: <MessageSquare className="h-6 w-6" />,
    value: 12500,
    label: 'Code Reviews',
    suffix: '+',
  },
  {
    icon: <Users className="h-6 w-6" />,
    value: 3200,
    label: 'Active Developers',
    suffix: '+',
  },
  {
    icon: <Code className="h-6 w-6" />,
    value: 8400,
    label: 'Submissions',
    suffix: '+',
  },
  {
    icon: <Star className="h-6 w-6" />,
    value: 4.8,
    label: 'Average Rating',
    suffix: '/5',
  },
]

function AnimatedCounter({
  value,
  suffix = '',
  duration = 2000,
  startAnimation,
}: {
  value: number
  suffix?: string
  duration?: number
  startAnimation: boolean
}) {
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    if (!startAnimation) return

    const isDecimal = value % 1 !== 0
    const steps = 60
    const increment = value / steps
    const stepTime = duration / steps
    let step = 0

    const timer = setInterval(() => {
      step++
      if (step >= steps) {
        setCurrent(value)
        clearInterval(timer)
      } else {
        setCurrent(isDecimal ? +(increment * step).toFixed(1) : Math.floor(increment * step))
      }
    }, stepTime)

    return () => clearInterval(timer)
  }, [value, duration, startAnimation])

  const display = value >= 1000 && value % 1 === 0
    ? current.toLocaleString()
    : current.toString()

  return (
    <span>
      {display}{suffix}
    </span>
  )
}

export function PlatformStats() {
  const ref = useRef<HTMLDivElement>(null)
  const isInView = useInView(ref, { once: true, margin: '-100px' })

  return (
    <ModernSection className="py-24 relative z-10">
      <div className="container mx-auto max-w-6xl px-4" ref={ref}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, index) => (
            <motion.div
              key={index}
              className="text-center space-y-3"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1, duration: 0.5 }}
            >
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 text-primary mx-auto">
                {stat.icon}
              </div>
              <div className="text-3xl md:text-4xl font-heading font-bold tracking-tight">
                <AnimatedCounter
                  value={stat.value}
                  suffix={stat.suffix}
                  startAnimation={isInView}
                />
              </div>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </ModernSection>
  )
}
