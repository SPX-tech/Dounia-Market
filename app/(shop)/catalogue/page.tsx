'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  PackageOpen,
  RotateCcw,
  Search,
  SearchX,
  type AppIcon,
} from '@/components/icons'
import { CATEGORY_META_BY_SLUG } from '@/components/shop/categories-meta'
import { v2Catalog } from '@/lib/v2/client'
import { parseMajorToMinor, SUPPORTED_CURRENCIES } from '@/lib/v2/money'
import type {
  Category,
  CurrencyCode,
  ListingCondition,
  ListingSort,
  ListingSummary,
  ListingType,
} from '@/lib/v2/types'
import { ProductCard } from '@/components/shop/product-card'
import { ProductCardSkeleton } from '@/components/shop/product-card-skeleton'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select as RadixSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 24

const CATEGORY_LABELS_FR: Record<string, string> = {
  electronics: 'Électronique',
  phones: 'Téléphones & Tablettes',
  fashion: 'Mode & Vêtements',
  home: 'Maison & Jardin',
  vehicles: 'Véhicules',
  beauty: 'Beauté & Santé',
  'baby-kids': 'Bébé & Enfants',
  sports: 'Sports & Loisirs',
  'food-grocery': 'Alimentation & Épicerie',
  services: 'Services',
}

const SORT_OPTIONS: Array<{ value: ListingSort; label: string }> = [
  { value: 'relevance', label: 'Pertinence' },
  { value: 'newest', label: 'Plus récents' },
  { value: 'price_asc', label: 'Prix croissant' },
  { value: 'price_desc', label: 'Prix décroissant' },
]

const CONDITION_OPTIONS: Array<{ value: 'all' | ListingCondition; label: string }> = [
  { value: 'all', label: 'Tous états' },
  { value: 'new', label: 'Neuf' },
  { value: 'like_new', label: 'Comme neuf' },
  { value: 'used', label: 'Occasion' },
  { value: 'for_parts', label: 'Pour pièces' },
]

const LISTING_TYPE_OPTIONS: Array<{ value: 'all' | ListingType; label: string }> = [
  { value: 'all', label: 'Tous vendeurs' },
  { value: 'c2c', label: 'Particuliers (C2C)' },
  { value: 'b2c', label: 'Boutiques (B2C)' },
]

function isValidSort(v: string | null): v is ListingSort {
  return SORT_OPTIONS.some((o) => o.value === v)
}

export default function CataloguePage() {
  return (
    <Suspense fallback={<CatalogueSkeleton />}>
      <CatalogueContent />
    </Suspense>
  )
}

function CatalogueContent() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const queryParam = searchParams.get('q') ?? ''
  const categoryParam = searchParams.get('cat') ?? searchParams.get('categorie') ?? 'all'
  const cityParam = searchParams.get('ville') ?? ''
  const conditionParam = (searchParams.get('etat') ?? 'all') as 'all' | ListingCondition
  const typeParam = (searchParams.get('type') ?? 'all') as 'all' | ListingType
  const currencyParam = (searchParams.get('devise') ?? 'all') as 'all' | CurrencyCode
  const minPriceParam = searchParams.get('min') ?? ''
  const maxPriceParam = searchParams.get('max') ?? ''
  const sortRaw = searchParams.get('tri')
  const sort: ListingSort = isValidSort(sortRaw) ? sortRaw : queryParam ? 'relevance' : 'newest'
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)

  const [searchInput, setSearchInput] = useState(queryParam)
  const [cityInput, setCityInput] = useState(cityParam)
  const [minInput, setMinInput] = useState(minPriceParam)
  const [maxInput, setMaxInput] = useState(maxPriceParam)

  const [categories, setCategories] = useState<Category[]>([])
  const [categoriesLoaded, setCategoriesLoaded] = useState(false)
  const [listings, setListings] = useState<ListingSummary[]>([])
  const [total, setTotal] = useState(0)
  const [loadedRequestKey, setLoadedRequestKey] = useState<string | null>(null)
  const [error, setError] = useState(false)

  // Keep input fields in sync when URL query parameters change externally.
  const [prevQueryParam, setPrevQueryParam] = useState(queryParam)
  if (prevQueryParam !== queryParam) {
    setPrevQueryParam(queryParam)
    setSearchInput(queryParam)
  }
  const [prevCityParam, setPrevCityParam] = useState(cityParam)
  if (prevCityParam !== cityParam) {
    setPrevCityParam(cityParam)
    setCityInput(cityParam)
  }
  const [prevMinParam, setPrevMinParam] = useState(minPriceParam)
  if (prevMinParam !== minPriceParam) {
    setPrevMinParam(minPriceParam)
    setMinInput(minPriceParam)
  }
  const [prevMaxParam, setPrevMaxParam] = useState(maxPriceParam)
  if (prevMaxParam !== maxPriceParam) {
    setPrevMaxParam(maxPriceParam)
    setMaxInput(maxPriceParam)
  }

  const setParams = useCallback(
    (updates: Record<string, string | null>, resetPage = true) => {
      const params = new URLSearchParams(searchParams.toString())
      params.delete('categorie')
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === '' || value === 'all') params.delete(key)
        else params.set(key, value)
      }
      if (resetPage) params.delete('page')
      const qs = params.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [router, pathname, searchParams],
  )

  // Debounce text search into URL.
  useEffect(() => {
    const handle = setTimeout(() => {
      if (searchInput.trim() !== queryParam) {
        setParams({ q: searchInput.trim() || null })
      }
    }, 300)
    return () => clearTimeout(handle)
  }, [searchInput, queryParam, setParams])

  // Load categories once.
  useEffect(() => {
    let active = true
    v2Catalog
      .listCategories()
      .then((res) => {
        if (active) setCategories(res.items ?? [])
      })
      .catch(() => {
        // Categories are optional; search still runs.
      })
      .finally(() => {
        if (active) setCategoriesLoaded(true)
      })
    return () => {
      active = false
    }
  }, [])

  // Resolve category slug or id to UUID for backend query.
  const resolvedCategoryId =
    categoryParam === 'all'
      ? undefined
      : categories.find((c) => c.id === categoryParam || c.slug === categoryParam)?.id ??
        (/^[0-9a-f-]{36}$/i.test(categoryParam) ? categoryParam : undefined)

  const requestKey = [
    queryParam,
    categoryParam,
    resolvedCategoryId ?? '',
    categoriesLoaded ? '1' : '0',
    cityParam,
    conditionParam,
    typeParam,
    currencyParam,
    minPriceParam,
    maxPriceParam,
    sort,
    String(page),
  ].join('|')

  const waitingForCategories =
    categoryParam !== 'all' && !resolvedCategoryId && !categoriesLoaded
  const loading = waitingForCategories || loadedRequestKey !== requestKey

  useEffect(() => {
    // Wait for categories lookup before resolving a slug-based category filter.
    if (waitingForCategories) {
      return
    }

    let active = true

    const priceCurrency: CurrencyCode = currencyParam === 'all' ? 'XAF' : currencyParam
    let minMinor: number | undefined
    let maxMinor: number | undefined
    try {
      if (minPriceParam.trim()) minMinor = parseMajorToMinor(minPriceParam, priceCurrency)
    } catch {
      minMinor = undefined
    }
    try {
      if (maxPriceParam.trim()) maxMinor = parseMajorToMinor(maxPriceParam, priceCurrency)
    } catch {
      maxMinor = undefined
    }

    v2Catalog
      .searchListings({
        q: queryParam || undefined,
        category_id: resolvedCategoryId,
        city: cityParam || undefined,
        condition: conditionParam === 'all' ? undefined : conditionParam,
        listing_type: typeParam === 'all' ? undefined : typeParam,
        currency: currencyParam === 'all' ? undefined : currencyParam,
        min_price_minor: minMinor,
        max_price_minor: maxMinor,
        status: 'active',
        sort,
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
      })
      .then((res) => {
        if (!active) return
        setError(false)
        setListings(res.items ?? [])
        setTotal(res.total ?? 0)
      })
      .catch(() => {
        if (active) setError(true)
      })
      .finally(() => {
        if (active) setLoadedRequestKey(requestKey)
      })

    return () => {
      active = false
    }
  }, [
    requestKey,
    waitingForCategories,
    queryParam,
    resolvedCategoryId,
    cityParam,
    conditionParam,
    typeParam,
    currencyParam,
    minPriceParam,
    maxPriceParam,
    sort,
    page,
  ])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const hasFilters = Boolean(
    queryParam ||
      categoryParam !== 'all' ||
      cityParam ||
      conditionParam !== 'all' ||
      typeParam !== 'all' ||
      currencyParam !== 'all' ||
      minPriceParam ||
      maxPriceParam,
  )

  function applyFacetForm(e: React.FormEvent) {
    e.preventDefault()
    setParams({
      q: searchInput.trim() || null,
      ville: cityInput.trim() || null,
      min: minInput.trim() || null,
      max: maxInput.trim() || null,
    })
  }

  function resetAll() {
    setSearchInput('')
    setCityInput('')
    setMinInput('')
    setMaxInput('')
    router.replace(pathname, { scroll: false })
  }

  return (
    <div className="container-page py-7 md:py-10">
      <header className="max-w-2xl">
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-foreground sm:text-3xl">
          Catalogue
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Recherche plein texte, filtres par ville, état, prix et type de vendeur.
        </p>
      </header>

      <div className="mt-6 space-y-4">
        <form onSubmit={applyFacetForm} className="space-y-3">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <Input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Rechercher un produit, une marque, un quartier..."
                aria-label="Rechercher un produit"
                className="h-11 pl-10"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <RadixSelect
                value={sort}
                onValueChange={(v) => setParams({ tri: v })}
              >
                <SelectTrigger className="h-11 w-[175px]" aria-label="Trier les annonces">
                  <ArrowUpDown className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                  <SelectValue placeholder="Trier" />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </RadixSelect>

              <Button type="submit" className="h-11">
                Filtrer
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
            <Input
              value={cityInput}
              onChange={(e) => setCityInput(e.target.value)}
              placeholder="Ville (ex: N'Djamena)"
              aria-label="Filtrer par ville"
              className="h-10"
            />

            <RadixSelect
              value={conditionParam}
              onValueChange={(v) => setParams({ etat: v })}
            >
              <SelectTrigger className="h-10 w-full" aria-label="Filtrer par état">
                <SelectValue placeholder="État" />
              </SelectTrigger>
              <SelectContent>
                {CONDITION_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </RadixSelect>

            <RadixSelect
              value={typeParam}
              onValueChange={(v) => setParams({ type: v })}
            >
              <SelectTrigger className="h-10 w-full" aria-label="Filtrer par type de vendeur">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                {LISTING_TYPE_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </RadixSelect>

            <RadixSelect
              value={currencyParam}
              onValueChange={(v) => setParams({ devise: v })}
            >
              <SelectTrigger className="h-10 w-full" aria-label="Filtrer par devise">
                <SelectValue placeholder="Devise" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes devises</SelectItem>
                {SUPPORTED_CURRENCIES.map((code) => (
                  <SelectItem key={code} value={code}>
                    {code}
                  </SelectItem>
                ))}
              </SelectContent>
            </RadixSelect>

            <Input
              inputMode="decimal"
              value={minInput}
              onChange={(e) => setMinInput(e.target.value)}
              placeholder="Prix min"
              aria-label="Prix minimum"
              className="h-10"
            />

            <Input
              inputMode="decimal"
              value={maxInput}
              onChange={(e) => setMaxInput(e.target.value)}
              placeholder="Prix max"
              aria-label="Prix maximum"
              className="h-10"
            />
          </div>
        </form>

        {categories.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <CategoryChip
              label="Tout"
              active={categoryParam === 'all'}
              onClick={() => setParams({ cat: null })}
            />
            {categories.map((cat) => {
              const meta = CATEGORY_META_BY_SLUG[cat.slug]
              return (
                <CategoryChip
                  key={cat.id}
                  label={CATEGORY_LABELS_FR[cat.slug] ?? cat.name}
                  icon={meta?.icon}
                  active={categoryParam === cat.slug || categoryParam === cat.id}
                  onClick={() => setParams({ cat: cat.slug })}
                />
              )
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          {!loading && !error && (
            <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
              {total} annonce{total > 1 ? 's' : ''}
            </p>
          )}
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={resetAll} className="gap-1.5 text-xs">
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              Réinitialiser
            </Button>
          )}
        </div>
      </div>

      <div className="mt-8">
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
              Une erreur est survenue lors de la recherche. Vérifiez votre connexion et réessayez.
            </p>
            <Button className="mt-6" onClick={() => location.reload()}>
              Réessayer
            </Button>
          </div>
        ) : listings.length === 0 ? (
          hasFilters ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-20 text-center shadow-soft">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary/60 text-muted-foreground">
                <SearchX className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />
              </div>
              <h2 className="mt-5 font-display text-xl font-bold tracking-tight">
                Aucune annonce trouvée
              </h2>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">
                Essayez un autre mot-clé ou élargissez vos filtres.
              </p>
              <Button variant="outline" className="mt-6" onClick={resetAll}>
                Réinitialiser les filtres
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-6 border-y border-border py-12 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex max-w-xl items-start gap-4">
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-accent/20 bg-accent/10 text-accent">
                  <PackageOpen className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.08em] text-muted-foreground">
                    Ouverture des annonces
                  </p>
                  <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-foreground">
                    Catalogue en préparation
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    Soyez le premier à publier un article sur Dounia Market et touchez directement les acheteurs.
                  </p>
                </div>
              </div>
              <Button asChild size="lg" className="shrink-0 bg-accent font-semibold text-accent-foreground hover:bg-accent/90">
                <Link href="/devenir-vendeur">Publier une annonce</Link>
              </Button>
            </div>
          )
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
              {listings.map((item) => (
                <ProductCard key={item.id} listing={item} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setParams({ page: String(page - 1) }, false)}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Précédent
                </Button>
                <span className="text-sm text-muted-foreground tabular-nums">
                  Page {page} sur {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setParams({ page: String(page + 1) }, false)}
                >
                  Suivant
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function CatalogueSkeleton() {
  return (
    <div className="container-page py-10 md:py-14">
      <div className="h-10 w-72 animate-pulse rounded-lg bg-secondary/60" />
      <div className="mt-8 h-11 w-full max-w-md animate-pulse rounded-lg bg-secondary/60" />
      <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    </div>
  )
}

function CategoryChip({
  label,
  icon: Icon,
  active,
  onClick,
}: {
  label: string
  icon?: AppIcon
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm',
        active
          ? 'border-accent bg-accent text-accent-foreground'
          : 'border-border bg-card text-muted-foreground hover:border-foreground/25 hover:text-foreground',
      )}
    >
      {Icon && (
        <Icon
          size={15}
          accent={active ? 'currentColor' : 'var(--accent)'}
          aria-hidden="true"
        />
      )}
      {label}
    </button>
  )
}
