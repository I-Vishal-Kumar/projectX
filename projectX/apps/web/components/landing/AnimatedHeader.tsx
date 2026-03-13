'use client'

import { motion } from 'motion/react'
import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@workspace/ui/components/button'

export function AnimatedHeader() {

  return (
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      whileInView={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"
    >
      <div className="container flex h-14 items-center">
        <motion.a
          href="/"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="flex items-center gap-2 opacity-0"
        >
          <Image
            src="/logo.png"
            alt="Project X Logo"
            width={32}
            height={32}
            className="h-8 w-8"
          />
          <span className="text-xl font-heading font-bold">Project X</span>
        </motion.a>
        <motion.div 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        transition={{ duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-1 items-center justify-end gap-4">
          <Link href="/login">
            <Button variant="ghost" className="opacity-0">Sign in</Button>
          </Link>
          <Link href="/register">
            <Button className="opacity-0">Get started</Button>
          </Link>
        </motion.div>
      </div>
    </motion.header>
  )
}

