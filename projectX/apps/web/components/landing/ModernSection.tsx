'use client'

import { ReactNode } from 'react'
import { motion, Variants } from 'motion/react'

interface ModernSectionProps {
  children: ReactNode
  className?: string
  id?: string
}

const containerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.1,
    },
  },
}

const itemVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 20,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: [0.16, 1, 0.3, 1],
    },
  },
}

export function ModernSection({ children, className = '', id }: ModernSectionProps) {
  return (
    <motion.section
      id={id}
      className={className}
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-100px' }}
    >
      {children}
    </motion.section>
  )
}

// Export item variants for children to use
export { itemVariants as modernSectionItemVariants }
