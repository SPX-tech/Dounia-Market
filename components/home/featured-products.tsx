'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, PackagePlus, PlusCircle } from 'lucide-react'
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
        {Array.from({ length: 4 }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    )
  }

  if (status === 'error' || listings.length === 0) {
    return (
      <div className="flex flex-col gap-6 border-y border-border py-12 sm:flex-row sm:items-center sm:justify-between sm:py-14">
        <div className="flex max-w-xl items-start gap-4">
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-accent/20 bg-accent/10 text-accent">
            <PackagePlus className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.08em] text-muted-foreground">
              Ouverture des annonces
            </p>
            <h3 className="mt-1 font-display text-xl font-bold tracking-tight text-foreground">
              Soyez le premier à publier un article
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {status === 'error'
                ? 'Le catalogue se rafraîchit. Réessayez dans quelques instants ou préparez déjà votre annonce.'
                : 'Aucune annonce active pour le moment. Créez votre profil vendeur en un clic et mettez un article en ligne en moins de 60 secondes.'}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <Button asChild size="lg" className="bg-accent font-semibold text-accent-foreground hover:bg-accent/90">
            <Link href="/devenir-vendeur">
              <PlusCircle className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              Publier une annonce
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="border-border bg-card">
            <Link href="/catalogue">
              Parcourir
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </Button>
        </div>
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
