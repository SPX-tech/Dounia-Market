'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { PackageSearch } from 'lucide-react'
import { v2Catalog } from '@/lib/v2/client'
import type { ListingSummary } from '@/lib/v2/types'
import { ProductCard } from '@/components/shop/product-card'
import { ProductCardSkeleton } from '@/components/shop/product-card-skeleton'
import { Button } from '@/components/ui/button'
import { RevealStagger, RevealItem } from '@/components/motion/reveal'

export function FeaturedProducts() {
  const [listings, setListings] = useState<ListingSummary[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    let active = true
    v2Catalog
      .searchListings({ status: 'active', sort: 'newest', limit: 12, offset: 0 })
      .then((res) => {
        if (!active) return
        setListings(res.items ?? [])
        setStatus('ready')
      })
      .catch(() => {
        if (active) setStatus('error')
      })
    return () => {
      active = false
    }
  }, [])

  if (status === 'loading') {
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    )
  }

  if (status === 'error' || listings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
          <PackageSearch className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <p className="mt-4 font-display text-lg font-semibold">Le catalogue arrive bientot</p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          De nouvelles annonces arrivent tres vite. Publiez la votre ou revenez bientot.
        </p>
        <Button asChild variant="outline" className="mt-6">
          <Link href="/catalogue">Voir le catalogue</Link>
        </Button>
      </div>
    )
  }

  return (
    <RevealStagger className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {listings.map((item) => (
        <RevealItem key={item.id} className="h-full">
          <ProductCard listing={item} />
        </RevealItem>
      ))}
    </RevealStagger>
  )
}
