'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Bell, Check, X, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { Button } from '@workspace/ui/components/button'
import { Badge } from '@workspace/ui/components/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@workspace/ui/components/tabs'
import { trpc } from '@/lib/trpc'
import { NotificationType } from '@/types'
import { FadeIn } from '@/components/shared/FadeIn'
import { cn } from '@workspace/ui/lib/utils'

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)
  
  if (diffInSeconds < 60) return 'just now'
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`
  return `${Math.floor(diffInSeconds / 604800)}w ago`
}

const typeIcons: Record<string, string> = {
  review: '\uD83D\uDCAC',
  submission: '\uD83D\uDCDD',
  points: '\u2B50',
  leaderboard: '\uD83C\uDFC6',
}

const PAGE_SIZE = 20

export default function NotificationsPage() {
  const [page, setPage] = useState(1)
  const [filter, setFilter] = useState<string>('all')
  const [activeTab, setActiveTab] = useState('unread')
  const utils = trpc.useUtils()

  const unreadOnly = activeTab === 'unread'
  const notificationsQuery = trpc.notification.list.useQuery({
    page,
    limit: PAGE_SIZE,
    unreadOnly,
  })
  const unreadCountQuery = trpc.notification.getUnreadCount.useQuery()

  const markAsReadMutation = trpc.notification.markAsRead.useMutation({
    onSuccess: () => {
      utils.notification.list.invalidate()
      utils.notification.getUnreadCount.invalidate()
    },
  })

  const markAllAsReadMutation = trpc.notification.markAllAsRead.useMutation({
    onSuccess: () => {
      utils.notification.list.invalidate()
      utils.notification.getUnreadCount.invalidate()
    },
  })

  const deleteMutation = trpc.notification.deleteNotification.useMutation({
    onSuccess: () => {
      utils.notification.list.invalidate()
      utils.notification.getUnreadCount.invalidate()
    },
  })

  const deleteAllMutation = trpc.notification.deleteAllNotifications.useMutation({
    onSuccess: () => {
      utils.notification.list.invalidate()
      utils.notification.getUnreadCount.invalidate()
    },
  })

  const notifications = notificationsQuery.data?.data ?? []
  const pagination = notificationsQuery.data?.pagination
  const unreadCount = unreadCountQuery.data?.count ?? 0

  // Client-side type filter
  const filteredNotifications = notifications.filter(
    (n: any) => filter === 'all' || n.type === filter
  )

  function renderNotificationCard(notification: any, index: number) {
    const icon = typeIcons[notification.type] || '\uD83D\uDD14'
    return (
      <motion.div
        key={notification.id || notification._id}
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 20 }}
        transition={{ delay: index * 0.03 }}
      >
        <div
          className={cn(
            'flex items-start gap-4 p-4 rounded-lg border transition-colors',
            notification.read ? 'opacity-60' : 'hover:bg-muted/50'
          )}
        >
          <div className="text-2xl">{icon}</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <p className="font-medium">{notification.title}</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {notification.message}
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  {formatRelativeTime(notification.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {!notification.read && (
                  <>
                    <div className="h-2 w-2 rounded-full bg-primary" />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      title="Mark as read"
                      onClick={() => markAsReadMutation.mutate({ id: notification.id || notification._id })}
                    >
                      <Check className="h-3 w-3" />
                    </Button>
                  </>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => deleteMutation.mutate({ id: notification.id || notification._id })}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <FadeIn>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold">Notifications</h1>
            <p className="text-muted-foreground mt-1">
              Stay updated with your activity
            </p>
          </div>
          <div className="flex gap-2">
            {unreadCount > 0 && (
              <Button
                variant="outline"
                onClick={() => markAllAsReadMutation.mutate()}
                disabled={markAllAsReadMutation.isPending}
              >
                <Check className="mr-2 h-4 w-4" />
                Mark all as read
              </Button>
            )}
            <Button
              variant="outline"
              onClick={() => deleteAllMutation.mutate()}
              disabled={deleteAllMutation.isPending || notifications.length === 0}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Clear all
            </Button>
          </div>
        </div>
      </FadeIn>

      <FadeIn delay={0.1}>
        <div className="flex gap-2 flex-wrap">
          {(['all', ...Object.values(NotificationType)] as const).map((type) => (
            <Button
              key={type}
              variant={filter === type ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter(type)}
            >
              {type === 'all' ? 'All' : type}
            </Button>
          ))}
        </div>
      </FadeIn>

      <FadeIn delay={0.2}>
        <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v); setPage(1) }} className="space-y-4">
          <TabsList>
            <TabsTrigger value="unread">
              Unread ({unreadCount})
            </TabsTrigger>
            <TabsTrigger value="all">All</TabsTrigger>
          </TabsList>

          <TabsContent value="unread">
            <Card>
              <CardHeader>
                <CardTitle>Unread Notifications</CardTitle>
              </CardHeader>
              <CardContent>
                {notificationsQuery.isLoading ? (
                  <div className="text-center py-12">
                    <p className="text-muted-foreground">Loading...</p>
                  </div>
                ) : filteredNotifications.length === 0 ? (
                  <div className="text-center py-12">
                    <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No unread notifications</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <AnimatePresence>
                      {filteredNotifications.map((n: any, i: number) => renderNotificationCard(n, i))}
                    </AnimatePresence>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="all">
            <Card>
              <CardHeader>
                <CardTitle>All Notifications</CardTitle>
              </CardHeader>
              <CardContent>
                {notificationsQuery.isLoading ? (
                  <div className="text-center py-12">
                    <p className="text-muted-foreground">Loading...</p>
                  </div>
                ) : filteredNotifications.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-muted-foreground">No notifications</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredNotifications.map((n: any, i: number) => renderNotificationCard(n, i))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between pt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || notificationsQuery.isFetching}
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {page} of {pagination.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= pagination.totalPages || notificationsQuery.isFetching}
            >
              Next
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        )}
      </FadeIn>
    </div>
  )
}
