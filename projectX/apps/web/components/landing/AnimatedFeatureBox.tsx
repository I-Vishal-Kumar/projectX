'use client'

import { useEffect, useRef, useState } from 'react'
import { Code, Trophy, Users, Zap, GitBranch, Star, type LucideIcon } from 'lucide-react'

const iconMap: Record<string, LucideIcon> = {
  Zap,
  GitBranch,
  Trophy,
  Star,
  Users,
  Code,
}

interface AnimatedFeatureBoxProps {
  iconName: string
  title: string
  description: string
  isActive: boolean
  index: number
}

export function AnimatedFeatureBox({
  iconName,
  title,
  description,
  isActive,
  index,
}: AnimatedFeatureBoxProps) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [borderProgress, setBorderProgress] = useState(0.3)
  const [isMobile, setIsMobile] = useState(false)
  const Icon = iconMap[iconName] || Code

  useEffect(() => {
    // Check if mobile
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768) // md breakpoint
    }
    
    checkMobile()
    window.addEventListener('resize', checkMobile)
    
    return () => {
      window.removeEventListener('resize', checkMobile)
    }
  }, [])

  useEffect(() => {
    // Only animate border on larger screens and when active
    if (!isActive || isMobile) return

    let animationId: number
    let startTime: number
    const duration = 6000 // 6 seconds for full border loop

    const animateBorder = (currentTime: number) => {
      if (!startTime) startTime = currentTime
      const elapsed = currentTime - startTime
      const progress = (elapsed % duration) / duration
      setBorderProgress(progress)
      animationId = requestAnimationFrame(animateBorder)
    }

    startTime = performance.now()
    animationId = requestAnimationFrame(animateBorder)

    return () => {
      cancelAnimationFrame(animationId)
    }
  }, [isActive, isMobile])


  return (
    <div
      ref={boxRef}
      className={`relative p-8 rounded-2xl  transition-all duration-700 overflow-hidden ${
        isActive
          ? 'bg-card border-primary/50 shadow-2xl shadow-primary/20 scale-105'
          : 'bg-card/30 border-border/30 opacity-40 scale-100'
      }`}
    >
      {/* Animated glowing border effect - only on larger screens */}
      {isActive && (
          <div
            className="absolute inset-0 border-[0.1px] border-accent/40 rounded-2xl pointer-events-none hidden md:block"
            style={{
              background: `conic-gradient(
                from ${borderProgress * 360}deg,
                transparent 0deg,
                transparent 340deg,
                var(--primary) 350deg,
                var(--primary) 360deg
              )`,
              mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              maskComposite: 'exclude',
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              padding: '1px',
              opacity: 0.6,
            }}
          />
      )}

      {/* Content */}
      <div className="relative z-10">
        <div
          className={`mb-4 inline-flex items-center justify-center w-12 h-12 rounded-xl transition-all duration-500 ${
            isActive
              ? 'bg-primary/20 text-primary scale-110'
              : 'bg-muted text-muted-foreground'
          }`}
        >
          <Icon className="h-6 w-6" />
        </div>

        <h3
          className={`text-xl font-heading font-semibold mb-2 transition-all duration-500 ${
            isActive ? 'text-foreground' : 'text-muted-foreground'
          }`}
        >
          {title}
        </h3>
        <p
          className={`leading-relaxed transition-all duration-500 ${
            isActive ? 'text-muted-foreground' : 'text-muted-foreground/60'
          }`}
        >
          {description}
        </p>
      </div>
    </div>
  )
}
