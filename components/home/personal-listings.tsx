'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ProductCard } from '@/components/shop/product-card'
import { v2Suggest } from '@/lib/v2/client'
import type { ListingSummary, Suggestions } from '@/lib/v2/types'
import { useAuth } from '@/stores/auth'

const SHOWN = 4

/** Signed-in users only. It sits under the newest listings, so that loading it moves nothing people are looking at. */
export function PersonalListings() {
  const userId = useAuth((s) => (s.status === 'authenticated' ? s.user?.id : undefined))
  return userId ? <Rows key={userId} /> : null
}

function Rows() {
  const [suggestions, setSuggestions] = useState<Suggestions | null>(null)
  const [viewed, setViewed] = useState<ListingSummary[]>([])

  useEffect(() => {
    let active = true
    // Each row is left out when it cannot be loaded: the page is complete without it.
    Promise.allSettled([v2Suggest.forMe(SHOWN), v2Suggest.recentlyViewed(SHOWN)]).then(([forMe, recent]) => {
      if (!active) return
      if (forMe.status === 'fulfilled') setSuggestions(forMe.value)
      if (recent.status === 'fulfilled') setViewed(recent.value.items ?? [])
    })
    return () => {
      active = false
    }
  }, [])

  const personal = suggestions?.basis === 'activity'
  return (
    <>
      <Row
        id="suggestions-heading"
        title={personal ? 'Pour vous' : 'Populaire en ce moment'}
        note={personal ? "D'après ce que vous regardez et recherchez." : undefined}
        items={suggestions?.items ?? []}
      />
      <Row id="viewed-heading" title="Vus récemment" items={viewed} />
    </>
  )
}

function Row({ id, title, note, items }: { id: string; title: string; note?: string; items: ListingSummary[] }) {
  if (items.length === 0) return null
  return (
    <section aria-labelledby={id} className="space-y-4">
      <div>
        <h2 id={id} className="text-lg font-semibold tracking-[-0.02em] text-foreground sm:text-xl">
          {title}
        </h2>
        {note && (
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            {note}{' '}
            <Link href="/compte/profil#suggestions" className="font-medium text-foreground underline-offset-4 hover:underline">
              Gérer
            </Link>
          </p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-x-3.5 gap-y-6 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-8">
        {items.map((item) => (
          <ProductCard key={item.id} listing={item} />
        ))}
      </div>
    </section>
  )
}
