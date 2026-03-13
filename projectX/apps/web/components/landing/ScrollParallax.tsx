'use client'

import { motion, useScroll, useTransform } from 'motion/react'
import { useRef } from 'react'

interface ScrollParallaxProps {
  children: React.ReactNode
  speed?: number
  className?: string
}

export function ScrollParallax({ children, speed = 0.5, className = '' }: ScrollParallaxProps) {
  const ref = useRef<HTMLDivElement>(null)

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  })

  const y = useTransform(scrollYProgress, [0, 1], [0, -100 * speed])
  const opacity = useTransform(scrollYProgress, [0, 1], [1, 0.8])

  return (
    <motion.div ref={ref} className={className} style={{ y, opacity }}>
      {children}
    </motion.div>
  )
}
