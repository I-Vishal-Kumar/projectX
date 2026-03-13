'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatedFeatureBox } from './AnimatedFeatureBox'
import { AnimatedIconGrid } from './AnimatedIconGrid'

interface Feature {
  iconName: string
  title: string
  description: string
}

interface PinnedFeatureSectionProps {
  features: Feature[]
}

export function PinnedFeatureSection({ features }: PinnedFeatureSectionProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const stickyRef = useRef<HTMLDivElement>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [scrollProgress, setScrollProgress] = useState(0)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    // Check if mobile on mount and resize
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
    // Only enable pinned scroll on larger screens
    if (isMobile) {
      setActiveIndex(0) // Show all features on mobile
      return
    }

    const container = containerRef.current
    const sticky = stickyRef.current
    if (!container || !sticky) return

    const handleScroll = () => {
      const containerRect = container.getBoundingClientRect()
      const containerTop = containerRect.top + window.scrollY
      const containerHeight = container.offsetHeight
      const viewportHeight = window.innerHeight

      // Calculate scroll progress (0 to 1)
      const scrollY = window.scrollY
      const startScroll = containerTop - viewportHeight
      const endScroll = containerTop + containerHeight - viewportHeight
      const scrollRange = endScroll - startScroll

      if (scrollY < startScroll) {
        setScrollProgress(0)
        setActiveIndex(0)
      } else if (scrollY > endScroll) {
        setScrollProgress(1)
        setActiveIndex(features.length - 1)
      } else {
        const progress = (scrollY - startScroll) / scrollRange
        setScrollProgress(progress)

        // Determine active feature based on scroll progress
        const featureProgress = progress * features.length
        const newActiveIndex = Math.min(
          Math.floor(featureProgress),
          features.length - 1
        )
        setActiveIndex(newActiveIndex)
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll() // Initial call

    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  }, [features.length, isMobile])

  return (
    <section
      ref={containerRef}
      id="features"
      className="relative py-32"
      style={!isMobile ? { minHeight: `${features.length * 100}vh` } : undefined}
    >
      {/* Mobile: Simple static grid */}
      {isMobile && (
        <div className="container mx-auto max-w-6xl px-4">
          <div className="text-center mb-16 space-y-4">
            <h2 className="text-4xl font-heading font-bold tracking-tight">
              Everything you need to level up
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              A comprehensive platform for collaborative code review and developer growth
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {features.map((feature, index) => (
              <AnimatedFeatureBox
                key={feature.title}
                iconName={feature.iconName}
                title={feature.title}
                description={feature.description}
                isActive={true}
                index={index}
              />
            ))}
          </div>
        </div>
      )}

      {/* Desktop: Pinned scroll animation */}
      {!isMobile && (
        <div
          ref={stickyRef}
          className="sticky top-0 h-screen flex items-center justify-center px-4 relative"
        >
          {/* Animated icon grid background */}
          <AnimatedIconGrid />
          
          <div className="container mx-auto max-w-6xl relative z-10">
            {/* Header - only show on first feature */}
            {activeIndex === 0 && (
              <div className="text-center mb-16 space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-700">
                <h2 className="text-4xl md:text-5xl font-heading font-bold tracking-tight">
                  Everything you need to level up
                </h2>
                <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                  A comprehensive platform for collaborative code review and developer growth
                </p>
              </div>
            )}

            {/* Feature display - responsive grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((feature, index) => (
                <AnimatedFeatureBox
                  key={feature.title}
                  iconName={feature.iconName}
                  title={feature.title}
                  description={feature.description}
                  isActive={index === activeIndex}
                  index={index}
                />
              ))}
            </div>

            {/* Progress indicator */}
            <div className="mt-12 flex justify-center gap-2">
              {features.map((_, index) => (
                <div
                  key={index}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    index === activeIndex
                      ? 'w-8 bg-primary'
                      : 'w-2 bg-muted-foreground/30'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
