'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Bell,
  BellOff,
  CheckCheck,
  Handshake,
  MessageSquare,
  Package,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { motion } from 'motion/react'
import { useAuth } from '@/stores/auth'
import {
  useNotifications,
  selectUnreadCount,
  type NotificationEntry,
} from '@/stores/notifications'
import { formatDateFr } from '@/components/shop/v2-labels'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

/**
 * Header bell + panel displaying live SSE notifications (messages, offers, orders).
 * Renders nothing for guests; SSE connects automatically via useAuth.
 */
export function NotificationsCenter() {
  const authStatus = useAuth((s) => s.status)
  const items = useNotifications((s) => s.items)
  const readIds = useNotifications((s) => s.readIds)
  const connected = useNotifications((s) => s.connected)
  const status = useNotifications((s) => s.status)
  const markRead = useNotifications((s) => s.markRead)
  const markAllRead = useNotifications((s) => s.markAllRead)
  const unread = useNotifications(selectUnreadCount)

  const [open, setOpen] = useState(false)

  if (authStatus !== 'authenticated') return null

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative text-muted-foreground"
          aria-label={
            unread > 0
              ? `Notifications, ${unread} non lue${unread > 1 ? 's' : ''}`
              : 'Notifications'
          }
          title="Notifications"
        >
          <Bell className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          {unread > 0 && (
            <motion.span
              key={unread}
              initial={{ scale: 0.5 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 18 }}
              className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground tabular-nums"
            >
              {unread > 99 ? '99+' : unread}
            </motion.span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-[min(92vw,380px)] rounded-2xl p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-sm font-semibold">Notifications</h2>
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium',
                connected
                  ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                  : 'border-border bg-secondary text-muted-foreground',
              )}
              title={connected ? 'Flux en direct actif' : `Etat: ${status}`}
            >
              {connected ? (
                <Wifi className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <WifiOff className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
              )}
              {connected ? 'En direct' : 'Reconnexion'}
            </span>
          </div>
          {unread > 0 && (
            <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs" onClick={markAllRead}>
              <CheckCheck className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              Tout lire
            </Button>
          )}
        </div>

        <div className="max-h-[min(60vh,420px)] overflow-y-auto" aria-live="polite">
          {items.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary/60 text-muted-foreground">
                <BellOff className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-medium">Aucune notification</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Messages, offres et mises a jour de commandes apparaitront ici en direct.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {items.map((n) => (
                <NotificationRow
                  key={n.id}
                  notification={n}
                  unread={!readIds.includes(n.id)}
                  onOpen={() => {
                    markRead(n.id)
                    setOpen(false)
                  }}
                />
              ))}
            </ul>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

function NotificationRow({
  notification,
  unread,
  onOpen,
}: {
  notification: NotificationEntry
  unread: boolean
  onOpen: () => void
}) {
  const Icon =
    notification.kind === 'message'
      ? MessageSquare
      : notification.kind === 'offer'
        ? Handshake
        : notification.kind === 'order'
          ? Package
          : Bell
  const date = formatDateFr(notification.createdAt, true)

  return (
    <li>
      <Link
        href={notification.href}
        onClick={onOpen}
        className={cn(
          'flex gap-3 px-4 py-3 transition-colors hover:bg-secondary/50',
          unread && 'bg-secondary/30',
        )}
      >
        <span
          className={cn(
            'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
            unread ? 'bg-primary/10 text-primary' : 'bg-secondary/60 text-muted-foreground',
          )}
        >
          <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className={cn('text-sm', unread ? 'font-semibold' : 'font-medium')}>
            {notification.title}
            {unread && <span className="sr-only"> (non lue)</span>}
          </p>
          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{notification.body}</p>
          {date && <p className="mt-1 text-[11px] text-muted-foreground/80">{date}</p>}
        </div>
      </Link>
    </li>
  )
}
