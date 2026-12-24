'use client'

import { use, useEffect, useState } from 'react'
import Link from 'next/link'
import { PackageOpen } from '@/components/icons'
import { v2Catalog } from '@/lib/v2/client'
import type { Category, ListingSummary } from '@/lib/v2/types'
import { ProductCard } from '@/components/shop/product-card'
import { ProductCardSkeleton } from '@/components/shop/product-card-skeleton'
import { categoryLabel } from '@/components/shop/categories-meta'
import { Button } from '@/components/ui/button'

function titleFromSlug(slug: string) {
  return decodeURIComponent(slug)
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export default function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const [category, setCategory] = useState<Category | null>(null)
  const [listings, setListings] = useState<ListingSummary[]>([])
  const [loadedSlug, setLoadedSlug] = useState<string | null>(null)
  const [error, setError] = useState(false)

  const loading = loadedSlug !== slug

  useEffect(() => {
    let active = true

    v2Catalog
      .listCategories()
      .then(async (res) => {
        if (!active) return
        const found = (res.items ?? []).find((c) => c.slug === slug || c.id === slug) ?? null
        setError(false)
        setCategory(found)
        if (!found) {
          setListings([])
          return
        }
        const page = await v2Catalog.searchListings({
          category_id: found.id,
          status: 'active',
          sort: 'newest',
          limit: 48,
          offset: 0,
        })
        if (active) setListings(page.items ?? [])
      })
      .catch(() => {
        if (active) setError(true)
      })
      .finally(() => {
        if (active) setLoadedSlug(slug)
      })

    return () => {
      active = false
    }
  }, [slug])

  const title = loadedSlug === slug && category ? categoryLabel(category) : titleFromSlug(slug)

  return (
    <div className="container-page py-10 md:py-14">
      <nav className="text-sm text-muted-foreground">
        <Link href="/catalogue" className="hover:text-foreground">
          Catalogue
        </Link>
        <span className="px-2">/</span>
        <span className="text-foreground">{title}</span>
      </nav>

      <header className="mt-4 max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight md:text-4xl">{title}</h1>
        <p className="mt-3 text-muted-foreground">
          Annonces actives dans la categorie {title.toLowerCase()}.
        </p>
      </header>

      <div className="mt-10">
        {loading ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-20 text-center shadow-soft">
            <h2 className="font-display text-xl font-bold tracking-tight">Chargement impossible</h2>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              Une erreur est survenue. Vérifiez votre connexion et réessayez.
            </p>
            <Button className="mt-6" onClick={() => location.reload()}>
              Réessayer
            </Button>
          </div>
        ) : listings.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-20 text-center shadow-soft">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary/60 text-muted-foreground">
              <PackageOpen className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <h2 className="mt-5 font-display text-xl font-bold tracking-tight">Aucun produit ici</h2>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              Cette catégorie n'a pas encore d'annonce. Découvrez le reste du catalogue.
            </p>
            <Button asChild className="mt-6">
              <Link href="/catalogue">Voir tout le catalogue</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {listings.map((item) => (
              <ProductCard key={item.id} listing={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
