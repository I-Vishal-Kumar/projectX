'use client'

import { motion } from 'motion/react'
import { Star } from 'lucide-react'
import { Card, CardContent } from '@workspace/ui/components/card'
import { Avatar, AvatarFallback } from '@workspace/ui/components/avatar'
import { cn } from '@workspace/ui/lib/utils'
import { ModernSection } from './ModernSection'

const featuredReviews = [
  {
    reviewer: { name: 'Sarah Chen', initials: 'SC' },
    rating: 5,
    feedback:
      'Excellent use of TypeScript generics here. The pattern you used for the API client is clean and extensible. One suggestion: consider adding error type narrowing for better downstream handling.',
    submissionTitle: 'Generic API Client with Retry Logic',
    language: 'TypeScript',
  },
  {
    reviewer: { name: 'Marcus Rodriguez', initials: 'MR' },
    rating: 5,
    feedback:
      'Really solid implementation of the observer pattern. The cleanup logic in useEffect is spot-on. I would suggest extracting the event mapping into a separate utility for reusability.',
    submissionTitle: 'React Custom Hook: useEventSource',
    language: 'React',
  },
  {
    reviewer: { name: 'Priya Sharma', initials: 'PS' },
    rating: 4,
    feedback:
      'Good approach to caching with LRU eviction. The time complexity is O(1) for both get and put. Consider adding a maxAge option so entries can expire independently of eviction.',
    submissionTitle: 'LRU Cache Implementation',
    language: 'Python',
  },
]

export function FeaturedReviews() {
  return (
    <ModernSection className="border-t bg-background py-32 relative z-10">
      <div className="container mx-auto max-w-6xl px-4">
        <motion.div
          className="text-center mb-16 space-y-4"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-4xl md:text-5xl font-heading font-bold tracking-tight">
            Reviews that make a difference
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            See how developers are helping each other write better code every day
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredReviews.map((review, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.15, duration: 0.5 }}
            >
              <Card className="h-full">
                <CardContent className="pt-6 space-y-4">
                  {/* Reviewer */}
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-primary/10 text-primary text-sm font-medium">
                        {review.reviewer.initials}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-sm">{review.reviewer.name}</p>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={cn(
                              'h-3.5 w-3.5',
                              i < review.rating
                                ? 'fill-yellow-400 text-yellow-400'
                                : 'text-muted-foreground'
                            )}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Feedback */}
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    "{review.feedback}"
                  </p>

                  {/* Submission info */}
                  <div className="pt-2 border-t">
                    <p className="text-xs text-muted-foreground">
                      Review for{' '}
                      <span className="font-medium text-foreground">
                        {review.submissionTitle}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {review.language}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </ModernSection>
  )
}
