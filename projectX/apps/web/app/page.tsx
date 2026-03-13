import Link from 'next/link'
import Image from 'next/image'
import { LenisProvider } from '@/components/providers/LenisProvider'
import { ModernHeader } from '@/components/landing/ModernHeader'
import { ModernHero } from '@/components/landing/ModernHero'
import { PinnedFeatureSection } from '@/components/landing/PinnedFeatureSection'
import { ModernSection } from '@/components/landing/ModernSection'
import { FeaturedReviews } from '@/components/landing/FeaturedReviews'
import { LeaderboardPreview } from '@/components/landing/LeaderboardPreview'
import { PlatformStats } from '@/components/landing/PlatformStats'
import { Button } from '@workspace/ui/components/button'
import { ArrowRight } from 'lucide-react'

const features = [
  {
    iconName: 'Zap',
    title: 'Instant Peer Reviews',
    description: 'Request reviews or pick open requests instantly. Invite specific reviewers for targeted feedback.',
  },
  {
    iconName: 'GitBranch',
    title: 'Skill Growth & Learning',
    description: 'See before-after versions of code. Learn from detailed feedback and tracked improvement metrics.',
  },
  {
    iconName: 'Trophy',
    title: 'Gamified Ranking',
    description: 'Weekly leaderboards for top reviewers, most improved coders, and active collaborators.',
  },
  {
    iconName: 'Star',
    title: 'Earn Points',
    description: 'Get rewarded for quality reviews, helpful feedback, and accepted suggestions.',
  },
  {
    iconName: 'Users',
    title: 'Build Your Profile',
    description: 'Showcase your review quality, consistency, and problem-solving ability to potential employers.',
  },
  {
    iconName: 'Code',
    title: 'GitHub Integration',
    description: 'Import code from repositories, sync your projects, and track improvements over time.',
  },
]

export default function LandingPage() {
  return (
    <LenisProvider>
    <div className="relative min-h-screen">
      {/* Header */}
      <ModernHeader />

      {/* Hero Section */}
      <div className="pt-16">
        <ModernHero />
      </div>

      {/* Platform Stats */}
      <PlatformStats />

      {/* Features Section - Pinned Scroll Animation */}
      <div className="relative z-10">
        <PinnedFeatureSection features={features} />
      </div>

      {/* How It Works */}
      <ModernSection className="border-t bg-muted/30 py-32 relative z-10">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16 space-y-4">
            <h2 className="text-4xl md:text-5xl font-heading font-bold tracking-tight">
              How it works
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Get started in minutes, not hours
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 max-w-5xl mx-auto">
            <div className="text-center space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 text-primary text-2xl font-bold mb-4">
                1
              </div>
              <h3 className="text-xl font-heading font-semibold">Submit Code</h3>
              <p className="text-muted-foreground">
                Share your code snippets or link GitHub repositories for review
              </p>
            </div>

            <div className="text-center space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 text-primary text-2xl font-bold mb-4">
                2
              </div>
              <h3 className="text-xl font-heading font-semibold">Get Reviews</h3>
              <p className="text-muted-foreground">
                Receive detailed feedback, suggestions, and improvement tips from peers
              </p>
            </div>

            <div className="text-center space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 text-primary text-2xl font-bold mb-4">
                3
              </div>
              <h3 className="text-xl font-heading font-semibold">Earn & Learn</h3>
              <p className="text-muted-foreground">
                Gain points, climb leaderboards, and improve your coding skills
              </p>
            </div>
          </div>
        </div>
      </ModernSection>

      {/* Featured Reviews */}
      <FeaturedReviews />

      {/* Leaderboard Preview */}
      <LeaderboardPreview />

      {/* CTA Section */}
      <ModernSection className="container mx-auto py-32 relative z-10">
        <div className="mx-auto max-w-4xl text-center space-y-8 px-4">
          <div className="space-y-4">
            <h2 className="text-4xl md:text-5xl font-heading font-bold tracking-tight">
              Ready to get started?
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Join thousands of developers improving their skills through collaborative code review
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/register">
              <Button size="lg" className="h-12 px-8 text-base group">
                Get Started Free
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="h-12 px-8 text-base">
                Sign in
              </Button>
            </Link>
          </div>
        </div>
      </ModernSection>

      {/* Footer */}
      <footer className="border-t py-12 relative z-10">
        <div className="container mx-auto max-w-6xl">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <Link href="/" className="flex items-center gap-2">
              <Image
                src="/logo.png"
                alt="Project X Logo"
                width={24}
                height={24}
                className="h-6 w-6"
              />
              <span className="font-heading font-semibold">Project X</span>
            </Link>
            <p className="text-sm text-muted-foreground text-center">
              Built for developers, by developers. © 2026 Project X
            </p>
          </div>
        </div>
      </footer>
    </div>
    </LenisProvider>
  )
}
