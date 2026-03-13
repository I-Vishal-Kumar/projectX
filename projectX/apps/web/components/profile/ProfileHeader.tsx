'use client'

import { Avatar, AvatarFallback, AvatarImage } from '@workspace/ui/components/avatar'
import { Button } from '@workspace/ui/components/button'
import { Badge } from '@workspace/ui/components/badge'
import { PointsBadge } from '../shared/PointsBadge'
import { Settings, Github } from 'lucide-react'
import Link from 'next/link'

interface ProfileHeaderProps {
  user: {
    id: string
    name: string
    email: string
    avatar?: string
    githubUsername?: string
    role: string
  }
  stats: {
    totalPoints: number
    reviewCount: number
    submissionCount: number
    rank: number
  }
  isOwnProfile?: boolean
}

export function ProfileHeader({ user, stats, isOwnProfile }: ProfileHeaderProps) {
  return (
    <div className="rounded-lg border bg-card p-6">
      <div className="flex items-start gap-6">
        <Avatar className="h-24 w-24">
          <AvatarImage src={user.avatar} alt={user.name} />
          <AvatarFallback className="text-2xl">{user.name[0]}</AvatarFallback>
        </Avatar>

        <div className="flex-1">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-heading font-bold">{user.name}</h1>
              <p className="text-muted-foreground">{user.email}</p>
              {user.githubUsername && (
                <div className="mt-2 flex items-center gap-2 text-sm">
                  <Github className="h-4 w-4" />
                  <a
                    href={`https://github.com/${user.githubUsername}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    @{user.githubUsername}
                  </a>
                </div>
              )}
            </div>
            {isOwnProfile && (
              <Link href="/settings">
                <Button variant="outline" size="sm">
                  <Settings className="mr-2 h-4 w-4" />
                  Edit Profile
                </Button>
              </Link>
            )}
          </div>

          <div className="mt-4 flex items-center gap-4">
            <PointsBadge points={stats.totalPoints} className="text-lg" />
            <Badge variant="outline">Rank #{stats.rank}</Badge>
            <Badge variant="secondary">{user.role}</Badge>
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-4 border-t pt-4">
        <div className="text-center">
          <div className="text-2xl font-bold">{stats.reviewCount}</div>
          <div className="text-sm text-muted-foreground">Reviews</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold">{stats.submissionCount}</div>
          <div className="text-sm text-muted-foreground">Submissions</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold">{stats.totalPoints}</div>
          <div className="text-sm text-muted-foreground">Total Points</div>
        </div>
      </div>
    </div>
  )
}

