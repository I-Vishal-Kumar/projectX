'use client'

import { useState } from 'react'
import { MessageCircle, Search, Plus, Loader2 } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@workspace/ui/components/avatar'
import { Badge } from '@workspace/ui/components/badge'
import { Input } from '@workspace/ui/components/input'
import { Button } from '@workspace/ui/components/button'
import { trpc } from '@/lib/trpc'
import { cn } from '@workspace/ui/lib/utils'

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

  if (diffInSeconds < 60) return 'now'
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h`
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d`
  return `${Math.floor(diffInSeconds / 604800)}w`
}

interface ConversationListProps {
  selectedUserId: string | null
  onSelectConversation: (userId: string) => void
  onNewMessage?: () => void
}

export function ConversationList({
  selectedUserId,
  onSelectConversation,
  onNewMessage,
}: ConversationListProps) {
  const [filter, setFilter] = useState('')

  const conversationsQuery = trpc.message.getConversations.useQuery({
    page: 1,
    limit: 50,
  })

  const conversations = conversationsQuery.data?.conversations ?? []

  const filtered = filter
    ? conversations.filter((c: any) =>
        c.partner?.name?.toLowerCase().includes(filter.toLowerCase())
      )
    : conversations

  if (conversationsQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-12 h-full">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (conversations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full px-6 text-center">
        <MessageCircle className="h-10 w-10 text-muted-foreground mb-3" />
        <p className="text-sm text-muted-foreground mb-4">No conversations yet</p>
        {onNewMessage && (
          <Button size="sm" variant="outline" onClick={onNewMessage} className="gap-1.5">
            <Plus className="h-4 w-4" />
            Start a conversation
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Search filter */}
      <div className="p-3 border-b shrink-0">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Search conversations..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="pl-8 h-8 text-sm"
          />
        </div>
      </div>

      {/* Conversation rows */}
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-8">
            No matches found
          </p>
        ) : (
          filtered.map((conversation: any) => {
            const isActive = selectedUserId === conversation.partner?.id
            const hasUnread = conversation.unread > 0

            return (
              <button
                key={conversation.partner?.id}
                onClick={() => onSelectConversation(conversation.partner?.id)}
                className={cn(
                  'flex items-center gap-3 w-full px-3 py-3 text-left transition-colors border-b border-border/50 last:border-b-0',
                  'hover:bg-muted/50',
                  isActive && 'bg-primary/5 hover:bg-primary/10'
                )}
              >
                <Avatar className="h-9 w-9 shrink-0">
                  <AvatarImage
                    src={conversation.partner?.avatar}
                    alt={conversation.partner?.name}
                  />
                  <AvatarFallback className="text-xs">
                    {conversation.partner?.name?.[0] || '?'}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={cn(
                        'text-sm truncate',
                        hasUnread ? 'font-semibold' : 'font-medium'
                      )}
                    >
                      {conversation.partner?.name}
                    </p>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {conversation.lastAt && (
                        <span className="text-[11px] text-muted-foreground">
                          {formatRelativeTime(conversation.lastAt)}
                        </span>
                      )}
                      {hasUnread && (
                        <Badge
                          variant="destructive"
                          className="h-4.5 min-w-4.5 rounded-full px-1.5 text-[10px] leading-none"
                        >
                          {conversation.unread}
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Last message preview */}
                  {conversation.lastMessage && (
                    <p
                      className={cn(
                        'text-xs truncate mt-0.5',
                        hasUnread
                          ? 'text-foreground/70'
                          : 'text-muted-foreground'
                      )}
                    >
                      {conversation.lastMessageIsOwn && (
                        <span className="text-muted-foreground">You: </span>
                      )}
                      {conversation.lastMessage}
                    </p>
                  )}
                </div>
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}
