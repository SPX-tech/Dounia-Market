import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { subscribeV2Events } from '@/lib/v2/client'
import { formatMinor } from '@/lib/v2/money'
import type { RealtimeEvent } from '@/lib/v2/types'

export type NotificationKind = 'message' | 'offer' | 'order' | 'system'

export interface NotificationEntry {
  id: string
  kind: NotificationKind
  eventType: string
  title: string
  body: string
  href: string
  conversationId?: string
  orderId?: string
  suborderId?: string
  createdAt: string
}

const MAX_ITEMS = 100
const MAX_READ_IDS = 300
const BASE_RECONNECT_MS = 1000
const MAX_RECONNECT_MS = 30_000

let unsubscribeStream: (() => void) | null = null
let reconnectTimer: ReturnType<typeof setTimeout> | null = null
let reconnectAttempt = 0
let desiredConnected = false

function buildNotificationFromEvent(event: RealtimeEvent): NotificationEntry {
  const createdAt = event.timestamp || new Date().toISOString()
  const convId = event.conversation_id || event.message?.conversation_id || event.offer?.conversation_id
  const msgId = event.message?.id
  const offerId = event.offer?.id
  const baseHref = convId ? `/messages?conversation=${encodeURIComponent(convId)}` : '/messages'

  switch (event.type) {
    case 'message.created':
      return {
        id: `msg:${msgId ?? `${convId ?? 'c'}:${createdAt}`}`,
        kind: 'message',
        eventType: event.type,
        title: 'Nouveau message',
        body: event.message?.body?.trim() || 'Vous avez recu un nouveau message.',
        href: baseHref,
        conversationId: convId,
        createdAt,
      }
    case 'offer.created':
      return {
        id: `offer:${offerId ?? `${convId ?? 'c'}:${createdAt}`}:created`,
        kind: 'offer',
        eventType: event.type,
        title: 'Nouvelle offre',
        body: event.offer
          ? `Offre de ${formatMinor(event.offer.amount_minor, event.offer.currency)} (x${event.offer.qty}).`
          : 'Une nouvelle offre a ete proposee.',
        href: baseHref,
        conversationId: convId,
        createdAt,
      }
    case 'offer.countered':
      return {
        id: `offer:${offerId ?? `${convId ?? 'c'}:${createdAt}`}:countered`,
        kind: 'offer',
        eventType: event.type,
        title: 'Contre-offre recue',
        body: event.offer
          ? `Nouvelle proposition: ${formatMinor(event.offer.amount_minor, event.offer.currency)}.`
          : 'Une contre-offre vous a ete envoyee.',
        href: baseHref,
        conversationId: convId,
        createdAt,
      }
    case 'offer.accepted':
      return {
        id: `offer:${offerId ?? `${convId ?? 'c'}:${createdAt}`}:accepted`,
        kind: 'offer',
        eventType: event.type,
        title: 'Offre acceptee',
        body: event.offer
          ? `Offre acceptee a ${formatMinor(event.offer.amount_minor, event.offer.currency)}.`
          : 'Votre offre a ete acceptee.',
        href: baseHref,
        conversationId: convId,
        createdAt,
      }
    case 'offer.declined':
      return {
        id: `offer:${offerId ?? `${convId ?? 'c'}:${createdAt}`}:declined`,
        kind: 'offer',
        eventType: event.type,
        title: 'Offre refusee',
        body: 'L offre a ete refusee.',
        href: baseHref,
        conversationId: convId,
        createdAt,
      }
    default: {
      if (
        event.type.startsWith('order.') ||
        event.type.startsWith('suborder.') ||
        event.type.startsWith('escrow.') ||
        event.type.startsWith('payout.')
      ) {
        const orderTarget = event.order_id ?? event.order_reference
        const href = event.type.startsWith('payout.')
          ? '/vendeur/finances'
          : orderTarget
            ? `/compte/commandes/${encodeURIComponent(orderTarget)}`
            : '/compte/commandes'
        return {
          id: `${event.type}:${orderTarget ?? event.suborder_id ?? createdAt}:${createdAt}`,
          kind: 'order',
          eventType: event.type,
          title: event.type.startsWith('payout.') ? 'Mise a jour reversement' : 'Mise a jour commande',
          body: event.status
            ? `Nouveau statut: ${event.status}.`
            : `Evenement: ${event.type}.`,
          href,
          orderId: event.order_id,
          suborderId: event.suborder_id,
          createdAt,
        }
      }

      return {
        id: `evt:${event.type}:${createdAt}`,
        kind: 'system',
        eventType: event.type,
        title: 'Notification',
        body: event.status ? `Statut: ${event.status}.` : event.type,
        href: '/compte',
        createdAt,
      }
    }
  }
}

function clearTimersAndStream() {
  if (reconnectTimer !== null) {
    clearTimeout(reconnectTimer)
    reconnectTimer = null
  }
  if (unsubscribeStream) {
    unsubscribeStream()
    unsubscribeStream = null
  }
}

interface NotificationsState {
  items: NotificationEntry[]
  readIds: string[]
  lastEvent: RealtimeEvent | null
  connected: boolean
  status: 'idle' | 'connecting' | 'connected' | 'reconnecting'
  connect: () => void
  disconnect: () => void
  pushEvent: (event: RealtimeEvent) => void
  markRead: (id: string) => void
  markConversationRead: (conversationId: string) => void
  markAllRead: () => void
  reset: () => void
}

export const useNotifications = create<NotificationsState>()(
  persist(
    (set, get) => {
      const openStream = () => {
        if (typeof EventSource === 'undefined' || !desiredConnected) return
        clearTimersAndStream()
        set({ status: reconnectAttempt > 0 ? 'reconnecting' : 'connecting', connected: false })

        unsubscribeStream = subscribeV2Events({
          onOpen: () => {
            reconnectAttempt = 0
            set({ connected: true, status: 'connected' })
          },
          onEvent: (event) => {
            get().pushEvent(event)
          },
          onError: () => {
            if (unsubscribeStream) {
              unsubscribeStream()
              unsubscribeStream = null
            }
            set({ connected: false, status: desiredConnected ? 'reconnecting' : 'idle' })
            if (!desiredConnected) return
            const delay = Math.min(MAX_RECONNECT_MS, BASE_RECONNECT_MS * 2 ** reconnectAttempt)
            reconnectAttempt += 1
            reconnectTimer = setTimeout(() => {
              reconnectTimer = null
              openStream()
            }, delay)
          },
        })
      }

      return {
        items: [],
        readIds: [],
        lastEvent: null,
        connected: false,
        status: 'idle',

        connect: () => {
          desiredConnected = true
          if (unsubscribeStream) return
          reconnectAttempt = 0
          openStream()
        },

        disconnect: () => {
          desiredConnected = false
          reconnectAttempt = 0
          clearTimersAndStream()
          set({ connected: false, status: 'idle' })
        },

        pushEvent: (event) => {
          const entry = buildNotificationFromEvent(event)
          const existing = get().items
          if (existing.some((item) => item.id === entry.id)) {
            set({ lastEvent: event })
            return
          }
          set({
            items: [entry, ...existing].slice(0, MAX_ITEMS),
            lastEvent: event,
          })
        },

        markRead: (id) => {
          const { readIds } = get()
          if (readIds.includes(id)) return
          set({ readIds: [...readIds, id].slice(-MAX_READ_IDS) })
        },

        markConversationRead: (conversationId) => {
          const matchingIds = get()
            .items.filter((item) => item.conversationId === conversationId)
            .map((item) => item.id)
          if (matchingIds.length === 0) return
          const merged = Array.from(new Set([...get().readIds, ...matchingIds]))
          set({ readIds: merged.slice(-MAX_READ_IDS) })
        },

        markAllRead: () => {
          const ids = get().items.map((item) => item.id)
          const merged = Array.from(new Set([...get().readIds, ...ids]))
          set({ readIds: merged.slice(-MAX_READ_IDS) })
        },

        reset: () => {
          desiredConnected = false
          reconnectAttempt = 0
          clearTimersAndStream()
          set({
            items: [],
            readIds: [],
            lastEvent: null,
            connected: false,
            status: 'idle',
          })
        },
      }
    },
    {
      name: 'dounia_market_notifications_v2',
      partialize: (s) => ({ readIds: s.readIds }),
    },
  ),
)

export const selectUnreadCount = (s: NotificationsState) =>
  s.items.filter((item) => !s.readIds.includes(item.id)).length
