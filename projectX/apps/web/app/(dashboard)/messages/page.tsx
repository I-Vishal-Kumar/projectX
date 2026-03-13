'use client'

import { useState } from 'react'
import { MessageCircle, Plus, Search, Loader2, ArrowLeft } from 'lucide-react'
import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@workspace/ui/components/dialog'
import { Avatar, AvatarFallback, AvatarImage } from '@workspace/ui/components/avatar'
import { ConversationList } from '@/components/messages/ConversationList'
import { MessageThread } from '@/components/messages/MessageThread'
import { useSearchParams } from 'next/navigation'
import { trpc } from '@/lib/trpc'
import { cn } from '@workspace/ui/lib/utils'

export default function MessagesPage() {
  const searchParams = useSearchParams()
  const initialUserId = searchParams.get('userId')
  const [selectedUserId, setSelectedUserId] = useState<string | null>(initialUserId)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const searchUsersQuery = trpc.user.searchUsers.useQuery(
    { query: searchQuery, limit: 10 },
    { enabled: dialogOpen && searchQuery.length >= 1 }
  )

  const handleSelectConversation = (userId: string) => {
    setSelectedUserId(userId)
  }

  const handleSelectFromSearch = (userId: string) => {
    setSelectedUserId(userId)
    setDialogOpen(false)
    setSearchQuery('')
  }

  const handleBack = () => {
    setSelectedUserId(null)
  }

  return (
    <div className="flex flex-col h-full p-4 md:p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 shrink-0">
        <div className="flex items-center gap-3">
          {/* Mobile back button when thread is open */}
          {selectedUserId && (
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={handleBack}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}
          <div>
            <h1 className="text-2xl font-heading font-bold">Messages</h1>
          </div>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1.5">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">New Message</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>New Message</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search users by name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                  autoFocus
                />
              </div>
              <div className="max-h-64 overflow-y-auto">
                {searchUsersQuery.isLoading && searchQuery.length >= 1 && (
                  <div className="flex justify-center py-6">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                )}
                {searchUsersQuery.data?.users?.map((user: any) => (
                  <button
                    key={user.id}
                    onClick={() => handleSelectFromSearch(user.id)}
                    className="flex items-center gap-3 w-full px-3 py-2.5 rounded-md hover:bg-muted transition-colors text-left"
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user.avatar} alt={user.name} />
                      <AvatarFallback className="text-xs">
                        {user.name?.[0] || '?'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{user.name}</p>
                      {user.email && (
                        <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      )}
                    </div>
                  </button>
                ))}
                {searchQuery.length >= 1 &&
                  !searchUsersQuery.isLoading &&
                  searchUsersQuery.data?.users?.length === 0 && (
                    <p className="text-center text-sm text-muted-foreground py-6">
                      No users found
                    </p>
                  )}
                {searchQuery.length === 0 && (
                  <p className="text-center text-sm text-muted-foreground py-6">
                    Type a name to search
                  </p>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Main content */}
      <div className="flex flex-1 min-h-0 border rounded-lg overflow-hidden bg-background">
        {/* Conversation list — hidden on mobile when thread is open */}
        <div
          className={cn(
            'w-full lg:w-80 xl:w-96 border-r flex-shrink-0 flex flex-col',
            selectedUserId ? 'hidden lg:flex' : 'flex'
          )}
        >
          <ConversationList
            selectedUserId={selectedUserId}
            onSelectConversation={handleSelectConversation}
            onNewMessage={() => setDialogOpen(true)}
          />
        </div>

        {/* Thread area — hidden on mobile when no thread selected */}
        <div
          className={cn(
            'flex-1 flex flex-col min-w-0',
            !selectedUserId ? 'hidden lg:flex' : 'flex'
          )}
        >
          {selectedUserId ? (
            <MessageThread userId={selectedUserId} />
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <MessageCircle className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground text-sm">
                  Select a conversation or start a new one
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
