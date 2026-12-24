'use client'

import { useEffect, useRef } from 'react'
import { v2Orders } from '@/lib/v2/client'
import type { Order } from '@/lib/v2/types'

const REFRESH_MS = 15_000

/** Keeps an order that waits for its payment up to date while the page is visible. */
export function usePendingOrder(order: Order | null, onChange: (order: Order) => void) {
  const latest = useRef(onChange)
  useEffect(() => {
    latest.current = onChange
  }, [onChange])

  const id = order?.status === 'pending_payment' ? order.id : null
  useEffect(() => {
    if (!id) return
    let active = true
    const refresh = () => {
      if (document.visibilityState !== 'visible') return
      v2Orders.get(id).then(
        (next) => {
          if (active) latest.current(next)
        },
        () => {
          // The next refresh tries again.
        },
      )
    }
    const timer = setInterval(refresh, REFRESH_MS)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      active = false
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [id])
}
