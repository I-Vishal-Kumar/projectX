'use client'

import { motion, Variants, useScroll, useTransform } from 'motion/react'
import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@workspace/ui/components/button'

const logoVariants: Variants = {
  hidden: {
    opacity: 0,
    scale: 0.95,
  },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: 0.5,
      ease: [0.16, 1, 0.3, 1],
    },
  },
}

const navItemVariants: Variants = {
  hidden: {
    opacity: 0,
    x: 10,
  },
  visible: (index: number) => ({
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.4,
      delay: index * 0.05,
      ease: [0.16, 1, 0.3, 1],
    },
  }),
}

export function ModernHeader() {
  const { scrollY } = useScroll()
  const opacity = useTransform(scrollY, [0, 100], [0.8, 1])

  return (
    <motion.header
      className="fixed top-0 left-0 right-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-sm"
      style={{ opacity }}
    >
      <div className="container mx-auto flex h-16 items-center justify-between">
        <motion.div
          variants={logoVariants}
          initial="hidden"
          animate="visible"
        >
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/logo.png"
              alt="Project X Logo"
              width={32}
              height={32}
              className="h-8 w-8"
            />
            <span className="text-lg font-heading font-semibold">Project X</span>
          </Link>
        </motion.div>

        <div className="flex items-center gap-4">
          <motion.div
            variants={navItemVariants}
            initial="hidden"
            animate="visible"
            custom={0}
          >
            <Link href="/login">
              <Button variant="ghost">Sign in</Button>
            </Link>
          </motion.div>
          <motion.div
            variants={navItemVariants}
            initial="hidden"
            animate="visible"
            custom={1}
          >
            <Link href="/register">
              <Button>Get started</Button>
            </Link>
          </motion.div>
        </div>
      </div>
    </motion.header>
  )
}
