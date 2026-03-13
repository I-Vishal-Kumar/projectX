'use client'

import { motion, Variants } from 'motion/react'
import { useMemo } from 'react'

type BlobConfig = {
  x: number
  y: number
  scale: number
  duration: number
  delay: number
}

export function AnimatedMeshBackground() {
  /**
   * Generate stable random values ONCE
   * (no re-randomization on re-render)
   */
  const blobs = useMemo<BlobConfig[]>(() => {
    return Array.from({ length: 6 }).map((_, index) => ({
      x: Math.random() * 200 - 100,
      y: Math.random() * 200 - 100,
      scale: 1.2 + Math.random() * 0.3,
      duration: 15 + Math.random() * 10,
      delay: index * 0.5,
    }))
  }, [])

  /**
   * Reusable animation variant
   */
  const blobVariants: Variants = {
    animate: (blob: BlobConfig) => ({
      x: [0, blob.x],
      y: [0, blob.y],
      scale: [1, blob.scale],
      transition: {
        duration: blob.duration,
        delay: blob.delay,
        repeat: Infinity,
        repeatType: 'reverse',
        ease: 'easeInOut',
      },
    }),
  }

  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden opacity-50 dark:opacity-40"
      aria-hidden="true"
    >
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-background/0 via-background/20 to-background/60" />

      {/* Blobs */}
      <motion.div
        className="gradient-blob absolute -left-1/4 top-1/4 h-[500px] w-[500px] rounded-full bg-gradient-to-br from-primary/40 via-primary/20 to-transparent blur-3xl"
        variants={blobVariants}
        custom={blobs[0]}
        animate="animate"
      />

      <motion.div
        className="gradient-blob absolute left-1/3 top-1/2 h-[600px] w-[600px] rounded-full bg-gradient-to-br from-secondary/40 via-secondary/20 to-transparent blur-3xl"
        variants={blobVariants}
        custom={blobs[1]}
        animate="animate"
      />

      <motion.div
        className="gradient-blob absolute right-1/4 top-1/3 h-[450px] w-[450px] rounded-full bg-gradient-to-br from-accent/40 via-accent/20 to-transparent blur-3xl"
        variants={blobVariants}
        custom={blobs[2]}
        animate="animate"
      />

      <motion.div
        className="gradient-blob absolute bottom-1/4 left-1/2 h-[550px] w-[550px] rounded-full bg-gradient-to-br from-primary/30 via-primary/10 to-transparent blur-3xl"
        variants={blobVariants}
        custom={blobs[3]}
        animate="animate"
      />

      <motion.div
        className="gradient-blob absolute right-1/3 bottom-1/3 h-[400px] w-[400px] rounded-full bg-gradient-to-br from-secondary/35 via-secondary/15 to-transparent blur-3xl"
        variants={blobVariants}
        custom={blobs[4]}
        animate="animate"
      />

      <motion.div
        className="gradient-blob absolute top-1/2 left-1/2 h-[700px] w-[700px] rounded-full bg-gradient-to-br from-primary/15 via-secondary/15 to-transparent blur-3xl"
        variants={blobVariants}
        custom={blobs[5]}
        animate="animate"
      />
    </div>
  )
}
