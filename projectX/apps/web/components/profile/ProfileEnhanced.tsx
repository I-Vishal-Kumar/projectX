'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'motion/react'
import { Trophy, Code, MessageSquare, TrendingUp, MapPin, Globe, Github, Linkedin, Twitter, UserPlus, UserMinus, Loader2, Mail, Flag } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { Badge } from '@workspace/ui/components/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@workspace/ui/components/avatar'
import { Button } from '@workspace/ui/components/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@workspace/ui/components/tabs'
import { Textarea } from '@workspace/ui/components/textarea'
import { Label } from '@workspace/ui/components/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@workspace/ui/components/dialog'
import { trpc } from '@/lib/trpc'
import { useSession } from 'next-auth/react'
import { FadeIn } from '@/components/shared/FadeIn'
import { StatCard } from '@/components/shared/StatCard'
import { AchievementsGrid } from '@/components/achievements/AchievementsGrid'
import { SubmissionListEnhanced } from '@/components/submissions/SubmissionListEnhanced'
import { ReviewList } from '@/components/reviews/ReviewList'
import { cn } from '@workspace/ui/lib/utils'

interface ProfileEnhancedProps {
  userId: string
  isOwnProfile?: boolean
}

export function ProfileEnhanced({ userId, isOwnProfile = false }: ProfileEnhancedProps) {
  const { data: session } = useSession()
  const isAuthenticated = !!session?.user
  const utils = trpc.useUtils()
  const router = useRouter()

  // Report dialog state
  const [showReportDialog, setShowReportDialog] = useState(false)
  const [reportReason, setReportReason] = useState('spam')
  const [reportDescription, setReportDescription] = useState('')

  const userQuery = trpc.user.getProfile.useQuery({ id: userId })
  const profileQuery = isOwnProfile
    ? trpc.user.getMyProfile.useQuery(undefined, { enabled: isAuthenticated })
    : trpc.user.getUserProfile.useQuery({ userId })
  const pointsQuery = trpc.points.getUserPoints.useQuery(
    { userId },
    { enabled: isAuthenticated }
  )
  const submissionsQuery = trpc.submission.getByUser.useQuery(
    { userId },
    { enabled: isAuthenticated }
  )
  const reviewsQuery = trpc.review.getUserReviews.useQuery(
    { userId },
    { enabled: isAuthenticated }
  )

  // Follow state (only for other users)
  const isFollowingQuery = trpc.user.isFollowing.useQuery(
    { followingId: userId },
    { enabled: isAuthenticated && !isOwnProfile }
  )
  const followMutation = trpc.user.followUser.useMutation({
    onSuccess: () => {
      utils.user.isFollowing.invalidate({ followingId: userId })
    },
  })
  const unfollowMutation = trpc.user.unfollowUser.useMutation({
    onSuccess: () => {
      utils.user.isFollowing.invalidate({ followingId: userId })
    },
  })
  const reportMutation = trpc.report.createReport.useMutation({
    onSuccess: () => {
      setShowReportDialog(false)
      setReportDescription('')
      setReportReason('spam')
    },
  })
  const isFollowing = isFollowingQuery.data ?? false
  const isFollowPending = followMutation.isPending || unfollowMutation.isPending

  const displayProfile = profileQuery.data
  const displayUser = userQuery.data

  if (userQuery.isLoading || profileQuery.isLoading) {
    return (
      <FadeIn>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Loading profile...</p>
        </div>
      </FadeIn>
    )
  }

  if (userQuery.error || profileQuery.error) {
    return (
      <FadeIn>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Unable to load profile.</p>
        </div>
      </FadeIn>
    )
  }

  if (!displayProfile || !displayUser) {
    return (
      <FadeIn>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Profile not found</p>
        </div>
      </FadeIn>
    )
  }

  const userSubmissions = submissionsQuery.data?.data ?? []
  const userReviews = reviewsQuery.data ?? []

  return (
    <div className="space-y-6">
      <FadeIn>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start gap-6">
              <Avatar className="h-24 w-24">
                <AvatarImage src={displayUser.avatar} alt={displayUser.name} />
                <AvatarFallback className="text-2xl">
                  {displayUser.name?.[0] ?? '?'}
                </AvatarFallback>
              </Avatar>

              <div className="flex-1 space-y-4">
                <div>
                  <h1 className="text-3xl font-heading font-bold">
                    {displayUser.name ?? 'Unknown User'}
                  </h1>
                  {displayProfile.bio && (
                    <p className="text-muted-foreground mt-2">{displayProfile.bio}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4 text-sm">
                  {displayProfile.location && (
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      <span>{displayProfile.location}</span>
                    </div>
                  )}
                  {displayProfile.website && (
                    <a
                      href={displayProfile.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-primary hover:underline"
                    >
                      <Globe className="h-4 w-4" />
                      <span>Website</span>
                    </a>
                  )}
                  {displayProfile.githubUrl && (
                    <a
                      href={displayProfile.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-primary hover:underline"
                    >
                      <Github className="h-4 w-4" />
                      <span>GitHub</span>
                    </a>
                  )}
                  {displayProfile.linkedinUrl && (
                    <a
                      href={displayProfile.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-primary hover:underline"
                    >
                      <Linkedin className="h-4 w-4" />
                      <span>LinkedIn</span>
                    </a>
                  )}
                  {displayProfile.twitterUrl && (
                    <a
                      href={displayProfile.twitterUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-primary hover:underline"
                    >
                      <Twitter className="h-4 w-4" />
                      <span>Twitter</span>
                    </a>
                  )}
                </div>

                {displayProfile.skills.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {displayProfile.skills.map((skill) => (
                      <Badge key={skill} variant="secondary" className="text-xs">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {isOwnProfile ? (
                <Button variant="outline" asChild>
                  <a href="/settings">Edit Profile</a>
                </Button>
              ) : isAuthenticated ? (
                <div className="flex flex-col gap-2">
                  <Button
                    variant={isFollowing ? 'outline' : 'default'}
                    onClick={() => {
                      if (isFollowing) {
                        unfollowMutation.mutate({ followingId: userId })
                      } else {
                        followMutation.mutate({ followingId: userId })
                      }
                    }}
                    disabled={isFollowPending}
                  >
                    {isFollowPending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : isFollowing ? (
                      <UserMinus className="mr-2 h-4 w-4" />
                    ) : (
                      <UserPlus className="mr-2 h-4 w-4" />
                    )}
                    {isFollowing ? 'Unfollow' : 'Follow'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push(`/messages?userId=${userId}`)}
                  >
                    <Mail className="mr-2 h-4 w-4" />
                    Message
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground"
                    onClick={() => setShowReportDialog(true)}
                  >
                    <Flag className="mr-2 h-4 w-4" />
                    Report
                  </Button>
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </FadeIn>

      <FadeIn delay={0.1}>
        <div className="grid gap-4 md:grid-cols-4">
          <StatCard
            title="Total Points"
            value={pointsQuery.data?.totalPoints?.toLocaleString() || '0'}
            icon={Trophy}
            delay={0}
          />
          <StatCard
            title="Reviews"
            value={displayProfile.stats.totalReviews}
            icon={MessageSquare}
            delay={0.1}
          />
          <StatCard
            title="Submissions"
            value={displayProfile.stats.totalSubmissions}
            icon={Code}
            delay={0.2}
          />
          <StatCard
            title="Avg Rating"
            value={displayProfile.stats.averageReviewRating.toFixed(1)}
            icon={TrendingUp}
            delay={0.3}
          />
        </div>
      </FadeIn>

      <FadeIn delay={0.2}>
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="submissions">Submissions ({userSubmissions.length})</TabsTrigger>
            <TabsTrigger value="reviews">Reviews ({userReviews.length})</TabsTrigger>
            <TabsTrigger value="achievements">Achievements</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Statistics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Acceptance Rate</span>
                    <span className="font-semibold">
                      {(displayProfile.stats.acceptanceRate * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Upvotes Received</span>
                    <span className="font-semibold">{displayProfile.stats.upvotesReceived}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Average Rating</span>
                    <span className="font-semibold">
                      {displayProfile.stats.averageReviewRating.toFixed(1)}/5.0
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Top Skills</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {(displayProfile.expertise.length > 0
                      ? displayProfile.expertise
                      : displayProfile.skills
                    )
                      .slice(0, 5)
                      .map((skill) => (
                        <div key={skill} className="flex items-center justify-between">
                          <span className="text-sm">{skill}</span>
                          <Badge variant="outline" className="text-xs capitalize">
                            Skill
                          </Badge>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="submissions">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {userSubmissions.map((submission, index) => (
                <motion.div
                  key={submission.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">{submission.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {submission.description}
                      </p>
                      <div className="flex items-center gap-2 mt-3">
                        <Badge variant="outline">{submission.language}</Badge>
                        <Badge variant="secondary">{submission.status}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="reviews">
            <ReviewList userId={userId} />
          </TabsContent>

          <TabsContent value="achievements">
            <AchievementsGrid userId={userId} />
          </TabsContent>
        </Tabs>
      </FadeIn>

      {/* Report User Dialog */}
      <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report User</DialogTitle>
            <DialogDescription>
              Report {displayUser?.name || 'this user'} for violating community guidelines.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="report-reason">Reason</Label>
              <Select value={reportReason} onValueChange={setReportReason}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a reason" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="spam">Spam</SelectItem>
                  <SelectItem value="inappropriate">Inappropriate Content</SelectItem>
                  <SelectItem value="harassment">Harassment</SelectItem>
                  <SelectItem value="plagiarism">Plagiarism</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="report-description">Description</Label>
              <Textarea
                id="report-description"
                placeholder="Please provide details about the issue..."
                value={reportDescription}
                onChange={(e) => setReportDescription(e.target.value)}
                rows={4}
              />
            </div>
            {reportMutation.error && (
              <p className="text-sm text-destructive">{reportMutation.error.message}</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowReportDialog(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={!reportDescription.trim() || reportMutation.isPending}
              onClick={() => {
                reportMutation.mutate({
                  entityType: 'user',
                  entityId: userId,
                  reason: reportReason as any,
                  description: reportDescription.trim(),
                })
              }}
            >
              {reportMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                'Submit Report'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
