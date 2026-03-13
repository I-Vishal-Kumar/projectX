'use client'

import Link from 'next/link'
import { Button } from '@workspace/ui/components/button'
import {motion} from 'motion/react'

export function AnimatedHero() {
  const title = 'Collaborative Code Review & Developer Ranking'
  const words = title.split(' ')
  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.1,
      },
    },
  }
  
  const wordVariants = {
    hidden: {
      opacity: 0,
      y: 30,
      scale: 0.9,
    },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.6,
        ease: [0.22, 1, 0.36, 1] as const,
      },
    },
  }
  
  const subtitleVariants = {
    hidden: {
      opacity: 0,
      y: 20,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.8,
        delay: 0.5,
        ease: [0.22, 1, 0.36, 1] as const,
      },
    },
  }
  
  const buttonContainerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.8,
      },
    },
  }
  
  const buttonVariants = {
    hidden: {
      opacity: 0,
      y: 20,
      scale: 0.95,
    },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1] as const,
      },
    },
  }
  

  return (
    <section className="container relative flex flex-col items-center gap-8 py-24 md:py-32">
      <motion.div
        className="flex flex-col items-center gap-4 text-center"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <h1 className="text-4xl font-heading font-bold leading-tight tracking-tighter md:text-6xl lg:text-7xl">
          {words.map((word, index) => (
            <motion.span
              key={index}
              variants={wordVariants}
              className="inline-block mr-2"
            >
              {word === 'Developer' || word === 'Ranking' ? (
                <span className="text-primary font-handwritten tracking-wider">
                  {word}
                </span>
              ) : (
                word
              )}
            </motion.span>
          ))}
        </h1>

        <motion.p
          className="max-w-[750px] text-lg text-muted-foreground sm:text-xl"
          variants={subtitleVariants}
        >
          Get instant peer reviews, earn points, climb leaderboards, and showcase your skills to employers.
          Turn code feedback into a gamified learning experience.
        </motion.p>

        <motion.div
          className="flex gap-4"
          variants={buttonContainerVariants}
        >
          <motion.div variants={buttonVariants}>
            <Link href="/register">
              <Button
                size="lg"
                className="h-12 px-8 transition-all hover:scale-105 hover:shadow-lg"
              >
                Start Reviewing
              </Button>
            </Link>
          </motion.div>

          <motion.div variants={buttonVariants}>
            <Link href="#features">
              <Button
                size="lg"
                variant="outline"
                className="h-12 px-8 transition-all hover:scale-105 hover:shadow-lg"
              >
                Learn More
              </Button>
            </Link>
          </motion.div>
        </motion.div>
      </motion.div>
    </section>
  )
}
