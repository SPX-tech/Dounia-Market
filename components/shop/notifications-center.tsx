'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  BellNotificationsIcon,
  BellOffIcon,
  CheckDoubleIcon,
  CloudOfflineIcon,
  ContractSignIcon,
  ShipmentIcon,
  SmsMessageIcon,
  WifiIcon,
} from '@/components/icons'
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
          className="relative h-9 w-9 text-foreground/75 hover:bg-secondary hover:text-foreground"
          aria-label={
            unread > 0
              ? `Notifications, ${unread} non lue${unread > 1 ? 's' : ''}`
              : 'Notifications'
          }
          title="Notifications"
        >
          <BellNotificationsIcon size={20} aria-hidden="true" />
          {unread > 0 && (
            <motion.span
              key={unread}
              initial={{ scale: 0.5 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 18 }}
              className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-semibold text-accent-foreground tabular-nums"
            >
              {unread > 99 ? '99+' : unread}
            </motion.span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-[min(92vw,380px)] rounded-xl p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold">Notifications</h2>
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium',
                connected
                  ? 'border-accent/25 bg-accent/10 text-accent'
                  : 'border-border bg-secondary text-muted-foreground',
              )}
              title={connected ? 'Flux en direct actif' : `État : ${status}`}
            >
              {connected ? (
                <WifiIcon size={12} aria-hidden="true" />
              ) : (
                <CloudOfflineIcon size={12} aria-hidden="true" />
              )}
              {connected ? 'En direct' : 'Reconnexion'}
            </span>
          </div>
          {unread > 0 && (
            <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs" onClick={markAllRead}>
              <CheckDoubleIcon size={14} aria-hidden="true" />
              Tout lire
            </Button>
          )}
        </div>

        <div className="max-h-[min(60vh,420px)] overflow-y-auto" aria-live="polite">
          {items.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground">
                <BellOffIcon size={20} aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-medium">Aucune notification</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Messages, offres et mises à jour de commandes apparaîtront ici en direct.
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
      ? SmsMessageIcon
      : notification.kind === 'offer'
        ? ContractSignIcon
        : notification.kind === 'order'
          ? ShipmentIcon
          : BellNotificationsIcon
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
            'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border',
            unread
              ? 'border-accent/25 bg-accent/10 text-accent'
              : 'border-border bg-background text-muted-foreground',
          )}
        >
          <Icon size={17} aria-hidden="true" />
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
