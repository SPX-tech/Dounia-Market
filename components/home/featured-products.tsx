'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRightIcon, PlusAddIcon, StorefrontAwningIcon } from '@/components/icons'
import { v2Catalog } from '@/lib/v2/client'
import type { ListingSummary } from '@/lib/v2/types'
import { ProductCard } from '@/components/shop/product-card'
import { ProductCardSkeleton } from '@/components/shop/product-card-skeleton'
import { Button } from '@/components/ui/button'
import { RevealStagger, RevealItem } from '@/components/motion/reveal'

const QUICK_PUBLISH_CATS = [
  { slug: 'phones', label: 'Téléphone' },
  { slug: 'vehicles', label: 'Véhicule' },
  { slug: 'fashion', label: 'Mode' },
  { slug: 'home', label: 'Maison' },
]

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
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    )
  }

  if (status === 'error' || listings.length === 0) {
    return (
      <div className="flex flex-col gap-5 rounded-xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div className="flex min-w-0 max-w-xl items-start gap-4">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-foreground">
            <StorefrontAwningIcon size={22} accent="var(--accent)" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-base font-semibold tracking-[-0.015em] text-foreground">
              {status === 'error'
                ? 'Catalogue momentanément indisponible'
                : 'Aucune annonce publiée pour le moment'}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {status === 'error'
                ? 'La liste se recharge dans un instant. Vous pouvez déjà préparer une annonce.'
                : 'Mettez votre premier article en vente gratuitement en moins d’une minute auprès d’acheteurs partout au Tchad.'}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {QUICK_PUBLISH_CATS.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/devenir-vendeur?cat=${encodeURIComponent(cat.slug)}`}
                  className="rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
                >
                  Vendre : {cat.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <Button
            asChild
            className="h-9 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Link href="/devenir-vendeur">
              <PlusAddIcon size={16} bold aria-hidden="true" />
              Déposer une annonce
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-9 rounded-lg border-border bg-background px-4 text-sm">
            <Link href="/catalogue">
              Catalogue
              <ArrowRightIcon size={15} aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <RevealStagger className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
      {listings.map((item) => (
        <RevealItem key={item.id} className="h-full">
          <ProductCard listing={item} />
        </RevealItem>
      ))}
    </RevealStagger>
  )
}
