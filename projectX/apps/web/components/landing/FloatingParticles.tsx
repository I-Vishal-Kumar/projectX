'use client'

import { motion, Variants } from 'motion/react'
import { useMemo } from 'react'

type ParticleConfig = {
  startX: number
  startY: number
  endX: number
  endY: number
  duration: number
  delay: number
}

export function FloatingParticles() {
  const particles = useMemo<ParticleConfig[]>(() => {
    return Array.from({ length: 20 }).map((_, index) => {
      const startX = Math.random() * 100
      const startY = Math.random() * 100
      return {
        startX,
        startY,
        endX: startX + (Math.random() * 40 - 20),
        endY: startY + (Math.random() * 40 - 20),
        duration: 8 + Math.random() * 4,
        delay: index * 0.3,
      }
    })
  }, [])

  const particleVariants: Variants = {
    animate: (config: ParticleConfig) => ({
      x: [`${config.startX}%`, `${config.endX}%`],
      y: [`${config.startY}%`, `${config.endY}%`],
      opacity: [0.3, 0.7, 0.3],
      scale: [1, 1.5, 1],
      transition: {
        duration: config.duration,
        delay: config.delay,
        repeat: Infinity,
        repeatType: 'reverse',
        ease: 'easeInOut',
      },
    }),
  }

  return (
    <div
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden"
      aria-hidden="true"
    >
      {particles.map((config, i) => (
        <motion.div
          key={i}
          className="particle absolute h-1 w-1 rounded-full bg-primary/20"
          variants={particleVariants}
          custom={config}
          animate="animate"
        />
      ))}
    </div>
  )
}
