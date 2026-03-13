'use client'

import { useState, useRef, useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Send, Loader2, CheckCheck } from 'lucide-react'
import { Button } from '@workspace/ui/components/button'
import { Textarea } from '@workspace/ui/components/textarea'
import { Avatar, AvatarFallback, AvatarImage } from '@workspace/ui/components/avatar'
import { trpc } from '@/lib/trpc'
import { useSession } from 'next-auth/react'
import { cn } from '@workspace/ui/lib/utils'

interface MessageThreadProps {
  userId: string
}

function formatTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

  if (diffInSeconds < 60) return 'now'
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`

  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function MessageThread({ userId }: MessageThreadProps) {
  const { data: session } = useSession()
  const utils = trpc.useUtils()
  const [message, setMessage] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  const conversationQuery = trpc.message.getConversation.useQuery(
    { otherUserId: userId, page: 1, limit: 100 },
    { refetchInterval: 10000 }
  )

  const partnerQuery = trpc.user.getProfile.useQuery({ id: userId })

  const sendMutation = trpc.message.sendMessage.useMutation({
    onSuccess: () => {
      utils.message.getConversation.invalidate({ otherUserId: userId })
      utils.message.getConversations.invalidate()
      setMessage('')
    },
  })

  const markAsReadMutation = trpc.message.markAsRead.useMutation({
    onSuccess: () => {
      utils.message.getConversation.invalidate({ otherUserId: userId })
      utils.message.getConversations.invalidate()
      utils.message.getUnreadCount.invalidate()
    },
  })

  const messages = conversationQuery.data?.messages ?? []
  const partner = partnerQuery.data

  // Mark messages as read
  const markedRef = useRef<Set<string>>(new Set())
  const lastUserIdRef = useRef<string>(userId)
  if (lastUserIdRef.current !== userId) {
    lastUserIdRef.current = userId
    markedRef.current.clear()
  }
  useEffect(() => {
    if (!session?.user?.id || !messages.length) return
    const myId = session.user.id
    const unreadIds = messages
      .filter((msg: any) => {
        const recipientId =
          typeof msg.recipientId === 'object'
            ? msg.recipientId?.id
            : msg.recipientId
        return (
          !msg.read &&
          recipientId === myId &&
          msg.id &&
          !markedRef.current.has(msg.id)
        )
      })
      .map((msg: any) => msg.id)
    unreadIds.forEach((id: string) => {
      markedRef.current.add(id)
      markAsReadMutation.mutate({ messageId: id })
    })
  }, [session?.user?.id, userId, messages.length])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim()) return
    sendMutation.mutate({
      recipientId: userId,
      content: message.trim(),
    })
  }

  if (conversationQuery.isLoading || partnerQuery.isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  // Group consecutive messages from same sender
  const grouped = messages.map((msg: any, i: number) => {
    const senderId =
      typeof msg.senderId === 'object' ? msg.senderId?.id : msg.senderId
    const prevMsg = i > 0 ? messages[i - 1] : null
    const prevSenderId = prevMsg
      ? typeof (prevMsg as any).senderId === 'object'
        ? (prevMsg as any).senderId?.id
        : (prevMsg as any).senderId
      : null
    const isFirstInGroup = senderId !== prevSenderId
    return { ...msg, senderId, isFirstInGroup }
  })

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b shrink-0">
        <Avatar className="h-8 w-8">
          <AvatarImage src={partner?.avatar} alt={partner?.name} />
          <AvatarFallback className="text-xs">
            {partner?.name?.[0] || '?'}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">
            {partner?.name || 'Unknown User'}
          </p>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
            No messages yet. Say hello!
          </div>
        ) : (
          <div className="space-y-0.5">
            <AnimatePresence>
              {grouped.map((msg: any) => {
                const isOwn = msg.senderId === session?.user?.id
                const senderObj =
                  typeof (messages.find((m: any) => {
                    const sid =
                      typeof m.senderId === 'object'
                        ? m.senderId?.id
                        : m.senderId
                    return sid === msg.senderId
                  }) as any)?.senderId === 'object'
                    ? (messages.find((m: any) => {
                        const sid =
                          typeof m.senderId === 'object'
                            ? m.senderId?.id
                            : m.senderId
                        return sid === msg.senderId
                      }) as any)?.senderId
                    : null
                const senderName = senderObj?.name
                const senderAvatar = senderObj?.avatar

                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className={cn(
                      'flex items-end gap-2',
                      isOwn ? 'justify-end' : 'justify-start',
                      msg.isFirstInGroup ? 'mt-3' : 'mt-0.5'
                    )}
                  >
                    {/* Partner avatar — only on first message in group */}
                    {!isOwn && (
                      <div className="w-7 shrink-0">
                        {msg.isFirstInGroup && (
                          <Avatar className="h-7 w-7">
                            <AvatarImage src={senderAvatar} />
                            <AvatarFallback className="text-[10px]">
                              {senderName?.[0] || '?'}
                            </AvatarFallback>
                          </Avatar>
                        )}
                      </div>
                    )}

                    <div
                      className={cn(
                        'max-w-[75%] px-3 py-2',
                        isOwn
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted',
                        // Rounded corners — adjust based on position in group
                        isOwn
                          ? msg.isFirstInGroup
                            ? 'rounded-2xl rounded-br-md'
                            : 'rounded-2xl rounded-br-md'
                          : msg.isFirstInGroup
                            ? 'rounded-2xl rounded-bl-md'
                            : 'rounded-2xl rounded-bl-md'
                      )}
                    >
                      {msg.subject && (
                        <p className="text-[11px] font-semibold mb-0.5 opacity-75">
                          {msg.subject}
                        </p>
                      )}
                      <p className="text-sm whitespace-pre-wrap break-words">
                        {msg.content}
                      </p>
                      <div
                        className={cn(
                          'flex items-center gap-1 mt-1',
                          isOwn ? 'justify-end' : 'justify-start'
                        )}
                      >
                        <span
                          className={cn(
                            'text-[10px]',
                            isOwn ? 'opacity-60' : 'text-muted-foreground'
                          )}
                        >
                          {formatTime(msg.createdAt)}
                        </span>
                        {/* Read receipt on own messages */}
                        {isOwn && (
                          <CheckCheck
                            className={cn(
                              'h-3 w-3',
                              msg.read
                                ? 'text-blue-400'
                                : 'opacity-40'
                            )}
                          />
                        )}
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Compose area */}
      <div className="border-t px-3 py-2.5 shrink-0">
        <form onSubmit={handleSubmit} className="flex items-end gap-2">
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type a message..."
            className="min-h-[40px] max-h-[120px] resize-none text-sm rounded-xl border-muted"
            rows={1}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSubmit(e)
              }
            }}
          />
          <Button
            type="submit"
            size="icon"
            className="h-9 w-9 rounded-full shrink-0"
            disabled={!message.trim() || sendMutation.isPending}
          >
            {sendMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </form>
      </div>
    </div>
  )
}
