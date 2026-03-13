'use client'

import { motion, Variants } from 'motion/react'
import { useMemo } from 'react'

type OrbConfig = {
  x: number
  y: number
  scale: number
  duration: number
  delay: number
}

export function GradientBackground() {
  const orbs = useMemo<OrbConfig[]>(() => {
    return Array.from({ length: 3 }).map((_, index) => ({
      x: Math.random() * 100 - 50,
      y: Math.random() * 100 - 50,
      scale: 1.2 + Math.random() * 0.3,
      duration: 20 + Math.random() * 10,
      delay: index * 2,
    }))
  }, [])

  const orbVariants: Variants = {
    animate: (config: OrbConfig) => ({
      x: [0, config.x],
      y: [0, config.y],
      scale: [1, config.scale],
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
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
      aria-hidden="true"
    >
      {/* Large gradient orbs */}
      <motion.div
        className="gradient-orb absolute top-0 left-1/4 w-[600px] h-[600px] rounded-full bg-primary/10 blur-3xl"
        variants={orbVariants}
        custom={orbs[0]}
        animate="animate"
      />
      <motion.div
        className="gradient-orb absolute top-1/2 right-1/4 w-[500px] h-[500px] rounded-full bg-secondary/10 blur-3xl"
        variants={orbVariants}
        custom={orbs[1]}
        animate="animate"
      />
      <motion.div
        className="gradient-orb absolute bottom-0 left-1/2 w-[550px] h-[550px] rounded-full bg-primary/5 blur-3xl"
        variants={orbVariants}
        custom={orbs[2]}
        animate="animate"
      />
    </div>
  )
}
