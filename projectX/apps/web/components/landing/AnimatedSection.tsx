'use client'

import { ReactNode } from 'react'

interface AnimatedSectionProps {
  children: ReactNode
  className?: string
}

export function AnimatedSection({ children, className = '' }: AnimatedSectionProps) {
  
  return (
    <section className={className}>
      {children}
    </section>
  )
}

