import { create } from 'zustand'
import { subscribeV2Events, v2Notifications } from '@/lib/v2/client'
import type { AppNotification, RealtimeEvent } from '@/lib/v2/types'

const BASE_RECONNECT_MS = 1000
const MAX_RECONNECT_MS = 30_000
const REFRESH_MS = 60_000
/** Several live events often describe one change: wait for them before asking the server once. */
const REFRESH_DELAY_MS = 600

let unsubscribeStream: (() => void) | null = null
let reconnectTimer: ReturnType<typeof setTimeout> | null = null
let refreshTimer: ReturnType<typeof setTimeout> | null = null
let pollTimer: ReturnType<typeof setInterval> | null = null
let reconnectAttempt = 0
let desiredConnected = false
/** Increases on sign-out, so that an answer still on its way is not shown to the next user. */
let session = 0

function closeStream() {
  if (reconnectTimer !== null) {
    clearTimeout(reconnectTimer)
    reconnectTimer = null
  }
  if (unsubscribeStream) {
    unsubscribeStream()
    unsubscribeStream = null
  }
}

function refreshWhenVisible() {
  if (document.visibilityState === 'visible') void useNotifications.getState().refresh()
}

function startPolling() {
  if (pollTimer !== null || typeof window === 'undefined') return
  pollTimer = setInterval(refreshWhenVisible, REFRESH_MS)
  document.addEventListener('visibilitychange', refreshWhenVisible)
}

function stopPolling() {
  if (pollTimer !== null) {
    clearInterval(pollTimer)
    pollTimer = null
    document.removeEventListener('visibilitychange', refreshWhenVisible)
  }
  if (refreshTimer !== null) {
    clearTimeout(refreshTimer)
    refreshTimer = null
  }
}

interface NotificationsState {
  items: AppNotification[]
  unreadCount: number
  /** True when the last request failed: the list may be missing or out of date. */
  failed: boolean
  lastEvent: RealtimeEvent | null
  connected: boolean
  connect: () => void
  disconnect: () => void
  refresh: () => Promise<void>
  /** Marks one notification as read, or all of them. */
  markRead: (id?: string) => Promise<void>
}

export const useNotifications = create<NotificationsState>()((set, get) => {
  const openStream = () => {
    if (typeof EventSource === 'undefined' || !desiredConnected) return
    closeStream()
    set({ connected: false })

    unsubscribeStream = subscribeV2Events({
      onOpen: () => {
        reconnectAttempt = 0
        set({ connected: true })
      },
      onEvent: (event) => {
        set({ lastEvent: event })
        if (refreshTimer === null) {
          refreshTimer = setTimeout(() => {
            refreshTimer = null
            void get().refresh()
          }, REFRESH_DELAY_MS)
        }
      },
      onError: () => {
        if (unsubscribeStream) {
          unsubscribeStream()
          unsubscribeStream = null
        }
        set({ connected: false })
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
    unreadCount: 0,
    failed: false,
    lastEvent: null,
    connected: false,

    connect: () => {
      void get().refresh()
      startPolling()
      desiredConnected = true
      if (unsubscribeStream) return
      reconnectAttempt = 0
      openStream()
    },

    disconnect: () => {
      session += 1
      desiredConnected = false
      reconnectAttempt = 0
      closeStream()
      stopPolling()
      set({ items: [], unreadCount: 0, failed: false, lastEvent: null, connected: false })
    },

    refresh: async () => {
      const asked = session
      try {
        const res = await v2Notifications.list()
        if (asked === session) {
          set({ items: res.notifications ?? [], unreadCount: res.unread_count, failed: false })
        }
      } catch {
        if (asked === session) set({ failed: true })
      }
    },

    markRead: async (id) => {
      const { items, unreadCount } = get()
      if (id && items.find((n) => n.id === id)?.read !== false) return
      set({
        items: items.map((n) => (!id || n.id === id ? { ...n, read: true } : n)),
        unreadCount: id ? Math.max(0, unreadCount - 1) : 0,
      })
      try {
        await v2Notifications.markRead(id ? [id] : [])
      } catch {
        await get().refresh()
      }
    },
  }
})

export const selectUnreadConversations = (s: NotificationsState) =>
  s.items.filter((n) => n.event === 'message.new' && !n.read).length
