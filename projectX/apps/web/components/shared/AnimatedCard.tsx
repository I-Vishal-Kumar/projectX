'use client'

import { HTMLMotionProps, motion } from 'motion/react'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { cn } from '@workspace/ui/lib/utils'

interface AnimatedCardProps extends HTMLMotionProps<"div"> {
  delay?: number
  hover?: boolean
}

export function AnimatedCard({ delay = 0, children, hover = true, className, ...props }: AnimatedCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: [0.16, 1, 0.3, 1] }}
      whileHover={hover ? { y: -4, transition: { duration: 0.2 } } : undefined}
      className={cn('h-full', className)}
      {...props}
    >
        <Card className="h-full transition-shadow duration-200 hover:shadow-lg">
          {children as React.ReactNode}
        </Card>
    </motion.div>
  )
}

export function AnimatedCardHeader({ children, className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <CardHeader className={className} {...props}>
      {children}
    </CardHeader>
  )
}

export function AnimatedCardTitle({ children, className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <CardTitle className={className} {...props}>
      {children}
    </CardTitle>
  )
}

export function AnimatedCardDescription({ children, className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <CardDescription className={className} {...props}>
      {children}
    </CardDescription>
  )
}

export function AnimatedCardContent({ children, className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <CardContent className={className} {...props}>
      {children}
    </CardContent>
  )
}

export function AnimatedCardFooter({ children, className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <CardFooter className={className} {...props}>
      {children}
    </CardFooter>
  )
}
