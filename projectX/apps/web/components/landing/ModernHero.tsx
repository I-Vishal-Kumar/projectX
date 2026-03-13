'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { Button } from '@workspace/ui/components/button'
import { ArrowRight } from 'lucide-react'
import { motion, useScroll, useTransform } from 'motion/react'

export function ModernHero() {
  const containerRef = useRef<HTMLDivElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const subtitleRef = useRef<HTMLParagraphElement>(null)
  const buttonsRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const heroSectionRef = useRef<HTMLElement>(null)

  // Scroll progress for the pinned section (150% of viewport)
  // The wrapper height is 250vh (150% + 100vh for initial view)
  const { scrollYProgress } = useScroll({
    target: wrapperRef,
    offset: ['start start', 'end end'],
  })

  // Transform values for zoom animation
  const contentScale = useTransform(scrollYProgress, [0, 1], [1, 2])
  const contentZ = useTransform(scrollYProgress, [0, 1], [0, 250])
  const contentOpacity = useTransform(contentScale, [1, 2], [1, 0.2])
  const heroScale = useTransform(scrollYProgress, [0, 1], [1, 1.4])
  const darkenOpacity = useTransform(scrollYProgress, [0, 1], [0, 0.6])

  useEffect(() => {
    if (!containerRef.current) return

    // Mask animation values - easy to edit
    // Initial: radial-gradient(63% 75% at 50% 0, #000 9%, #0000 110%)
    // Final: radial-gradient(ellipse 80% 70% at 50% 0%, #000 70%, transparent 110%)
    const animationDuration = 1200 // milliseconds

    // Animate mask-image from initial to final value
    if (gridRef.current) {
      // Set initial mask immediately to prevent flickering
      gridRef.current.style.maskImage = 'radial-gradient(63% 75% at 50% 0, #000 9%, #0000 110%)'
      gridRef.current.style.webkitMaskImage = 'radial-gradient(63% 75% at 50% 0, #000 9%, #0000 110%)'
      
      // Extract values for animation
      const initialValues = { ellipseX: 63, ellipseY: 75, stop: 9 }
      const finalValues = { ellipseX: 80, ellipseY: 85, stop: 70 }
      
      // Easing: cubic-bezier(0.16, 1, 0.3, 1)
      const easeOutCubic = (t: number) => {
        if (t <= 0) return 0
        if (t >= 1) return 1
        return 1 - Math.pow(1 - t, 3)
      }
      
      const startTime = performance.now()
      
      const updateMask = (currentTime: number) => {
        const elapsed = currentTime - startTime
        const progress = Math.min(elapsed / animationDuration, 1)
        const eased = easeOutCubic(progress)
        
        const ellipseX = initialValues.ellipseX + (finalValues.ellipseX - initialValues.ellipseX) * eased
        const ellipseY = initialValues.ellipseY + (finalValues.ellipseY - initialValues.ellipseY) * eased
        const stop = initialValues.stop + (finalValues.stop - initialValues.stop) * eased
        
        if (gridRef.current) {
          const maskValue = `radial-gradient(ellipse ${ellipseX}% ${ellipseY}% at 50% 0%, #000 ${stop}%, transparent 110%)`
          gridRef.current.style.maskImage = maskValue
          gridRef.current.style.webkitMaskImage = maskValue
        }
        
        if (progress < 1) {
          requestAnimationFrame(updateMask)
        }
      }
      
      requestAnimationFrame(updateMask)
    }

    // Animate title words using manual animation for smooth control
    if (titleRef.current) {
      const words = Array.from(titleRef.current.querySelectorAll('.word')) as HTMLElement[]
      words.forEach((word, index) => {
        const delay = index * 50 // 50ms delay per word
        const startTime = performance.now() + delay
        const duration = 800
        
        const animateWord = (currentTime: number) => {
          const elapsed = currentTime - startTime
          if (elapsed < 0) {
            requestAnimationFrame(animateWord)
            return
          }
          
          const progress = Math.min(elapsed / duration, 1)
          // Easing: cubic-bezier(0.16, 1, 0.3, 1)
          const eased = progress < 1 ? 1 - Math.pow(1 - progress, 3) : 1
          
          word.style.opacity = String(eased)
          word.style.transform = `translateY(${20 * (1 - eased)}px)`
          
          if (progress < 1) {
            requestAnimationFrame(animateWord)
          }
        }
        requestAnimationFrame(animateWord)
      })
    }

    // Animate subtitle
    if (subtitleRef.current) {
      const startTime = performance.now() + 400
      const duration = 800
      
      const animateSubtitle = (currentTime: number) => {
        const elapsed = currentTime - startTime
        if (elapsed < 0) {
          requestAnimationFrame(animateSubtitle)
          return
        }
        
        const progress = Math.min(elapsed / duration, 1)
        const eased = progress < 1 ? 1 - Math.pow(1 - progress, 3) : 1
        
        subtitleRef.current!.style.opacity = String(eased)
        subtitleRef.current!.style.transform = `translateY(${20 * (1 - eased)}px)`
        
        if (progress < 1) {
          requestAnimationFrame(animateSubtitle)
        }
      }
      requestAnimationFrame(animateSubtitle)
    }

    // Animate buttons
    if (buttonsRef.current) {
      const buttons = Array.from(buttonsRef.current.querySelectorAll('a')) as HTMLElement[]
      buttons.forEach((button, index) => {
        const delay = 600 + index * 100
        const startTime = performance.now() + delay
        const duration = 600
        
        const animateButton = (currentTime: number) => {
          const elapsed = currentTime - startTime
          if (elapsed < 0) {
            requestAnimationFrame(animateButton)
            return
          }
          
          const progress = Math.min(elapsed / duration, 1)
          const eased = progress < 1 ? 1 - Math.pow(1 - progress, 3) : 1
          
          button.style.opacity = String(eased)
          button.style.transform = `translateY(${20 * (1 - eased)}px)`
          
          if (progress < 1) {
            requestAnimationFrame(animateButton)
          }
        }
        requestAnimationFrame(animateButton)
      })
    }
  }, [])

  const title = "Code Review, Reimagined"
  const words = title.split(' ')

  return (
    <div ref={wrapperRef} className="relative" style={{ height: '250vh' }}>
      <motion.section
        ref={heroSectionRef}
        className="sticky top-0 min-h-screen flex items-center justify-center overflow-hidden"
        style={{
          scale: heroScale,
          transformOrigin: 'center center',
        }}
      >
        {/* Darkening overlay on scroll */}
        <motion.div
          className="absolute inset-0 bg-black pointer-events-none z-20"
          style={{
            opacity: darkenOpacity,
          }}
        />

        {/* Subtle gradient background */}
        <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-muted/20" />
        
        {/* Animated grid pattern */}
        <div 
          ref={gridRef}
          className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff17_1px,transparent_1px),linear-gradient(to_bottom,#ffffff30_0px,transparent_1px)] bg-[size:54px_54px]"
          style={{
            maskImage: 'radial-gradient(63% 75% at 50% 0, #000 9%, #0000 110%)',
            WebkitMaskImage: 'radial-gradient(63% 75% at 50% 0, #000 9%, #0000 110%)',
          }}
        />
        
        <motion.div
          className="w-full relative z-10"
          style={{
            opacity: contentOpacity,
          }}
        >
        <motion.div
          ref={containerRef}
          className="w-full"
          style={{
            scale: contentScale,
            z: contentZ,
            transformOrigin: 'center center',
          }}
        >
          <div className="sm:hidden overflow-visible w-8 h-8 absolute right-0 top-1/2 -translate-y-1/2 flex items-center">
            <motion.p
              className="
                rotate-90
                origin-center
                text-xs
                -m-[222px]
                text-muted-foreground/50
                leading-relaxed
                whitespace-nowrap
              "
            >
              Gamified code reviews for teams.&nbsp;
              <span className="text-accent/50">
                peer reviews | earn points | showcase your skills.
              </span>
            </motion.p>
          </div>

          <div className="mx-auto max-w-7xl text-center space-y-8 px-4">
            <h1
              ref={titleRef}
              className="sm:text-5xl text-4xl md:text-6xl lg:text-7xl font-heading font-bold tracking-tight"
            >
              {words.map((word, index) => (
                <span key={index} className="word inline-block mr-3 opacity-0">
                  {word === 'Reimagined' ? (
                    <span className="bg-gradient-to-r text-4xl sm:text-5xl/normal md:text-6xl lg:text-7xl/normal font-family-handwritten from-primary to-primary/60 bg-clip-text text-transparent">
                      {word}
                    </span>
                  ) : (
                    word
                  )}
                </span>
              ))}
            </h1>
            
            <motion.p
              ref={subtitleRef}
              className="hidden sm:block text-xs md:text-sm text-muted-foreground max-w-2xl mx-auto leading-relaxed opacity-0"
            >
              Turn code feedback into a gamified learning experience. Get instant peer reviews, 
              earn points, and showcase your skills.
            </motion.p>

            <div ref={buttonsRef} className="sm:flex hidden flex-row items-center justify-center gap-4 sm:pt-4">
              <Link href="/register">
                <Button size="lg" className="h-12 px-8 text-base group opacity-0">
                  Get Started
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link href="#features">
                <Button size="lg" variant="outline" className="h-12 px-8 text-base opacity-0">
                  Learn More
                </Button>
              </Link>
            </div>

            {/* Stats */}
            <div className="pt-16 sm:pt-16 grid grid-cols-3 gap-8 max-w-2xl mx-auto">
              <div className="space-y-1">
                <div className="text-3xl font-bold text-accent-foreground/90">10K+</div>
                <div className="text-3xs sm:text-sm text-muted-foreground">Active Dev&apos;s</div>
              </div>
              <div className="space-y-1">
                <div className="text-3xl font-bold text-accent-foreground/90">50K+</div>
                <div className="text-3xs sm:text-sm text-muted-foreground">Code Reviews</div>
              </div>
              <div className="space-y-1">
                <div className="text-3xl font-bold text-accent-foreground/90">99%</div>
                <div className="text-3xs sm:text-sm text-muted-foreground">Satisfaction</div>
              </div>
            </div>
          </div>
        </motion.div>
        </motion.div>
      </motion.section>
    </div>
  )
}
