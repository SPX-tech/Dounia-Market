'use client'

import { useEffect } from 'react'
import { v2Suggest } from '@/lib/v2/client'
import { useAuth } from '@/stores/auth'

/** Remembers that a signed-in user opened a listing, to suggest others. Visitors without an account are not recorded. */
export function RecordView({ listingId }: { listingId: string }) {
  const status = useAuth((s) => s.status)

  useEffect(() => {
    if (status !== 'authenticated') return
    v2Suggest.recordView(listingId).catch(() => {
      // The page works without it: there is nothing to tell.
    })
  }, [status, listingId])

  return null
}
