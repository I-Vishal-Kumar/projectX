'use client'

import { useMemo } from 'react'
import { motion } from 'motion/react'

interface AnimatedStepProps {
  number: number
  title: string
  description: string
  index: number
}

export function AnimatedStep({ number, title, description }: AnimatedStepProps) {
  
  const v = useMemo(()=>{
    const numberVariants = {
      hidden: {
        opacity: 0,
        y: 20,
      },
      visible: {
        opacity: 1,
        y: 0,
      },
    }
  
    const contentVariants = {
      hidden: {
        opacity: 0,
        y: 20,
      },
      visible: {
        opacity: 1,
        y: 0,
      },
    }

    return {
      numberVariants,
      contentVariants,
    }
  }, [])

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <div
        className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-2xl font-bold text-primary-foreground"
      >
        <motion.div variants={v.numberVariants} initial="hidden" animate="visible">
          {number}
        </motion.div>
      </div>
      <motion.div variants={v.contentVariants} initial="hidden" animate="visible" className="opacity-0">
        <h3 className="text-xl font-heading font-semibold">{title}</h3>
        <p className="text-muted-foreground">{description}</p>
      </motion.div>
    </div>
  )
}

