'use client'

import { motion } from 'motion/react'
import { Button } from '@workspace/ui/components/button'

export function AnimatedCTA() {
  return (
    <div className="mx-auto flex max-w-[980px] flex-col items-center gap-4 text-center">
      <motion.h2
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 30, scale: 0.95 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="text-3xl font-heading font-bold leading-tight tracking-tighter md:text-5xl opacity-0"
      >
        Ready to Level Up Your Code?
      </motion.h2>
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        transition={{ duration: 0.6, delay: 0.2,  ease: [0.22, 1, 0.36, 1] }}
        className="max-w-[750px] text-lg text-muted-foreground opacity-0"
      >
        Join thousands of developers improving their skills through collaborative code review
      </motion.p>
      <div className="flex gap-4 mt-4">
        <motion.a
          href="/register" className="opacity-0"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.6, delay: 0.2,  ease: [0.22, 1, 0.36, 1] }}
         >
          <Button 
            size="lg" 
            className="h-12 px-8 transition-all hover:scale-110 hover:shadow-xl"
          >
            Get Started Free
          </Button>
        </motion.a>
      </div>
    </div>
  )
}

