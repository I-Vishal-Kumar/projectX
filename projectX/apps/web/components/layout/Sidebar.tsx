'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { cn } from '@workspace/ui/lib/utils'
import { 
  Home, 
  Code, 
  Trophy, 
  User, 
  Settings,
  MessageSquare,
  ClipboardList,
  Award,
  Star,
} from 'lucide-react'
import { trpc } from '@/lib/trpc'
import { useSession } from 'next-auth/react'
import { Badge } from '@workspace/ui/components/badge'

const navigation: { name: string; href: string; icon: typeof Home; showUnread?: boolean }[] = [
  { name: 'Dashboard', href: '/dashboard', icon: Home },
  { name: 'Submissions', href: '/submissions', icon: Code },
  { name: 'Review Queue', href: '/review-queue', icon: ClipboardList },
  { name: 'Leaderboard', href: '/leaderboard', icon: Trophy },
  { name: 'Messages', href: '/messages', icon: MessageSquare, showUnread: true },
  { name: 'Achievements', href: '/achievements', icon: Award },
  { name: 'Points', href: '/points', icon: Star },
  { name: 'Profile', href: '/profile', icon: User },
]

export function Sidebar() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const unreadCount = trpc.message.getUnreadCount.useQuery(undefined, {
    enabled: !!session?.user,
  })

  return (
    <aside className="z-30 mt-4 h-[calc(100vh-3.5rem)] w-64 border-r bg-background">
      <div className="flex h-full flex-col gap-4 p-4">
        {/* Logo / Brand */}
        <Link href="/dashboard" className="flex items-center gap-2 px-2">
          <Image
            src="/logo.png"
            alt="Project X Logo"
            width={40}
            height={40}
            className="h-12 w-10"
          />
          <div>
            <h2 className="text-lg font-heading font-semibold">Project X</h2>
            <p className="text-xs text-muted-foreground">Code Review</p>
          </div>
        </Link>

        {/* Navigation */}
        <nav className="flex-1 space-y-1">
          {navigation.map((item) => {
            const isActive = pathname === item.href || pathname?.startsWith(item.href + '/')
            const count = item.showUnread && unreadCount.data ? unreadCount.data : 0
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.name}
                {count > 0 && (
                  <Badge variant="destructive" className="ml-auto h-5 min-w-5 rounded-full px-1.5 text-xs">
                    {count > 99 ? '99+' : count}
                  </Badge>
                )}
              </Link>
            )
          })}
        </nav>

        {/* Settings at bottom */}
        <Link
          href="/settings"
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
            pathname === '/settings'
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
          )}
        >
          <Settings className="h-4 w-4" />
          Settings
        </Link>
      </div>
    </aside>
  )
}
