'use client'

import { useState, useEffect, useRef } from 'react'
import { Search, Loader2, Code } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import { ThemeToggle } from './ThemeToggle'
import { NotificationBellEnhanced } from '../shared/NotificationBellEnhanced'
import { Avatar, AvatarFallback, AvatarImage } from '@workspace/ui/components/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@workspace/ui/components/dropdown-menu'
import { signOut, useSession } from 'next-auth/react'
import { trpc } from '@/lib/trpc'

export function Header() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState('')
  const [showResults, setShowResults] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)

  const autocompleteUsersQuery = trpc.search.autocompleteUsers.useQuery(
    { query: searchQuery, limit: 5 },
    { enabled: searchQuery.length >= 1 }
  )
  const searchSubmissionsQuery = trpc.search.searchSubmissions.useQuery(
    { query: searchQuery, limit: 5, page: 1 },
    { enabled: searchQuery.length >= 1 }
  )

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSearchSelectUser = (userId: string) => {
    setShowResults(false)
    setSearchQuery('')
    router.push(`/profile/${userId}`)
  }

  const handleSearchSelectSubmission = (submissionId: string) => {
    setShowResults(false)
    setSearchQuery('')
    router.push(`/submissions/${submissionId}`)
  }

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      setShowResults(false)
      router.push(`/submissions?q=${encodeURIComponent(searchQuery.trim())}`)
    }
  }

  if (status === 'loading') {
    return (
      <header className="container py-2 z-50 mx-auto w-full border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
        <div className="flex items-center justify-between gap-4 h-10">
          <Link href="/dashboard" className="flex items-center gap-2 shrink-0">
            <Image
              src="/logo.png"
              alt="Project X Logo"
              width={28}
              height={28}
              className="h-7 w-7"
            />
            <span className="text-lg font-heading font-bold hidden sm:inline">Project X</span>
          </Link>
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      </header>
    )
  }

  return (
    <header className="container py-2 z-50 mx-auto w-full border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="flex items-center gap-4">
        <Link href="/dashboard" className="flex items-center gap-2 shrink-0">
          <Image
            src="/logo.png"
            alt="Project X Logo"
            width={28}
            height={28}
            className="h-7 w-7"
          />
          <span className="text-lg font-heading font-bold hidden sm:inline">Project X</span>
        </Link>
        <div className="flex flex-1 items-center gap-4">
          <div className="relative flex-1 max-w-md" ref={searchRef}>
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search users and submissions..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setShowResults(e.target.value.length >= 1)
              }}
              onFocus={() => {
                if (searchQuery.length >= 1) setShowResults(true)
              }}
              onKeyDown={handleSearchKeyDown}
            />
            {showResults && searchQuery.length >= 1 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-popover border rounded-lg shadow-lg z-50 max-h-80 overflow-y-auto">
                {autocompleteUsersQuery.isLoading && searchSubmissionsQuery.isLoading ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  <>
                    {autocompleteUsersQuery.data && autocompleteUsersQuery.data.length > 0 && (
                      <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground border-b">
                        Users
                      </div>
                    )}
                    {autocompleteUsersQuery.data?.map((user: { id: string; name?: string; email?: string; avatar?: string }) => (
                      <button
                        key={`user-${user.id}`}
                        className="flex items-center gap-3 w-full px-4 py-2.5 hover:bg-accent text-left transition-colors"
                        onClick={() => handleSearchSelectUser(user.id)}
                      >
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={user.avatar} alt={user.name} />
                          <AvatarFallback className="text-xs">{user.name?.[0] || 'U'}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{user.name}</p>
                          {user.email && (
                            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                          )}
                        </div>
                      </button>
                    ))}
                    {searchSubmissionsQuery.data?.data && searchSubmissionsQuery.data.data.length > 0 && (
                      <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground border-b mt-1">
                        Submissions
                      </div>
                    )}
                    {searchSubmissionsQuery.data?.data?.map((sub: { id: string; title?: string; language?: string }) => (
                      <button
                        key={`sub-${sub.id}`}
                        className="flex items-center gap-3 w-full px-4 py-2.5 hover:bg-accent text-left transition-colors"
                        onClick={() => handleSearchSelectSubmission(sub.id)}
                      >
                        <Code className="h-8 w-8 text-muted-foreground" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{sub.title || 'Untitled'}</p>
                          {sub.language && (
                            <p className="text-xs text-muted-foreground truncate">{sub.language}</p>
                          )}
                        </div>
                      </button>
                    ))}
                    {(!autocompleteUsersQuery.data || autocompleteUsersQuery.data.length === 0) &&
                      (!searchSubmissionsQuery.data?.data || searchSubmissionsQuery.data.data.length === 0) && (
                        <div className="px-4 py-3 text-sm text-muted-foreground">
                          No users or submissions found
                        </div>
                      )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <NotificationBellEnhanced />
          
          <ThemeToggle />
          
          {session?.user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={session.user.image || ''} alt={session.user.name || ''} />
                    <AvatarFallback>{session.user.name?.[0] || 'U'}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{session.user.name}</p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {session.user.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/profile">Profile</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/settings">Settings</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => signOut({ callbackUrl: '/login' })}>
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button variant="outline" size="sm" asChild>
              <Link href="/login">Sign In</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  )
}
