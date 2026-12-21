import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowRightIcon,
  KeyEscrowIcon,
  PasswordPinIcon,
  PlusAddIcon,
  SmsMessageIcon,
} from '@/components/icons'
import { Button } from '@/components/ui/button'
import { FeaturedProducts } from '@/components/home/featured-products'
import { CATEGORY_META_BY_SLUG, DEFAULT_CATEGORIES, type CategoryMeta } from '@/components/shop/categories-meta'
import { buildUpstreamV2Url } from '@/lib/v2/server'
import type { Category, ListCategoriesOutputBody } from '@/lib/v2/types'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Dounia Market - Achetez et vendez partout au Tchad',
  description:
    "Marketplace d'achat et de vente entre particuliers et boutiques au Tchad. N'Djamena, Moundou, Sarh, Abéché. Prix négociables et paiement protégé par code PIN.",
}

const PROTECTION_ITEMS = [
  {
    icon: KeyEscrowIcon,
    title: 'Séquestre intégré',
    desc: 'Les fonds restent bloqués jusqu’à la confirmation de la remise de l’article.',
  },
  {
    icon: PasswordPinIcon,
    title: 'Validation par code PIN',
    desc: 'Un code unique à 6 chiffres libère le paiement uniquement après vérification.',
  },
  {
    icon: SmsMessageIcon,
    title: 'Offres directes',
    desc: 'Discutez avec le vendeur et négociez le prix dans la messagerie intégrée.',
  },
]

const QUICK_FILTERS = [
  { href: '/catalogue', label: 'Tout' },
  { href: '/catalogue?type=c2c', label: 'Particuliers' },
  { href: '/catalogue?type=b2c', label: 'Boutiques' },
  { href: '/catalogue?tri=newest', label: 'Nouveautés' },
]

async function fetchLiveCategories(): Promise<CategoryMeta[]> {
  try {
    const res = await fetch(buildUpstreamV2Url('categories'), {
      next: { revalidate: 300 },
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) return DEFAULT_CATEGORIES
    const data = (await res.json()) as ListCategoriesOutputBody
    const active = (data.items ?? []).filter((c: Category) => c.is_active && c.slug)
    if (active.length === 0) return DEFAULT_CATEGORIES
    return active.map((c) => {
      const meta = CATEGORY_META_BY_SLUG[c.slug]
      if (meta) return meta
      return {
        slug: c.slug,
        label: c.name,
        shortLabel: c.name,
        subtitle: 'Annonces',
        icon: DEFAULT_CATEGORIES[0].icon,
      }
    })
  } catch {
    return DEFAULT_CATEGORIES
  }
}

export default async function HomePage() {
  const categories = await fetchLiveCategories()

  return (
    <div className="container-page flex flex-col gap-8 py-6 md:gap-9 md:py-8">
      {/* Compact utilitarian marketplace intro strip */}
      <section className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 max-w-2xl">
          <h1 className="text-xl font-semibold leading-tight tracking-[-0.02em] text-foreground sm:text-2xl">
            Achetez et vendez partout au Tchad
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Particuliers et boutiques à N&apos;Djamena, Moundou, Sarh et Abéché. Prix négociables en direct et remise protégée par code PIN.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <Button
            asChild
            size="sm"
            className="h-9 rounded-lg bg-accent px-4 text-xs font-medium text-accent-foreground hover:bg-accent/90 sm:text-sm"
          >
            <Link href="/devenir-vendeur">
              <PlusAddIcon size={16} bold aria-hidden="true" />
              Déposer une annonce
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            variant="outline"
            className="h-9 rounded-lg border-border bg-card px-4 text-xs font-medium text-foreground hover:bg-secondary sm:text-sm"
          >
            <Link href="/catalogue">
              Parcourir
              <ArrowRightIcon size={15} aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>

      {/* All 10 live Go v2 categories rendered cleanly with @pictarel/react two-tone icons */}
      <section aria-labelledby="categories-heading" className="space-y-3.5">
        <div className="flex items-center justify-between gap-4">
          <h2 id="categories-heading" className="text-base font-semibold tracking-[-0.02em] text-foreground">
            Catégories
          </h2>
          <Link
            href="/catalogue"
            className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
          >
            Voir tout le catalogue
            <ArrowRightIcon size={14} aria-hidden="true" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {categories.map((cat) => {
            const Icon = cat.icon
            return (
              <Link
                key={cat.slug}
                href={`/catalogue?cat=${encodeURIComponent(cat.slug)}`}
                className="group flex min-w-0 items-center gap-3 rounded-lg border border-border bg-card px-3 py-3 transition-colors hover:border-accent/55 hover:bg-secondary/40"
              >
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-background text-foreground transition-colors group-hover:border-accent/30 group-hover:bg-accent/5">
                  <Icon size={19} accent="var(--accent)" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-medium leading-tight text-foreground">
                    {cat.shortLabel}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                    {cat.subtitle}
                  </span>
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Live listings section visible above the fold on desktop */}
      <section aria-labelledby="recent-listings-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="recent-listings-heading" className="text-lg font-semibold tracking-[-0.02em] text-foreground">
              Annonces récentes
            </h2>
            <div className="flex flex-wrap items-center gap-1.5" aria-label="Filtres rapides">
              {QUICK_FILTERS.map((f, idx) => (
                <Link
                  key={f.href}
                  href={f.href}
                  className={
                    idx === 0
                      ? 'rounded-md border border-foreground/20 bg-card px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-accent'
                      : 'rounded-md border border-border bg-transparent px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-border hover:bg-card hover:text-foreground'
                  }
                >
                  {f.label}
                </Link>
              ))}
            </div>
          </div>
          <Link
            href="/catalogue"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-accent hover:underline"
          >
            Tout afficher
            <ArrowRightIcon size={14} aria-hidden="true" />
          </Link>
        </div>

        <FeaturedProducts />
      </section>

      {/* Understated transaction mechanics strip */}
      <section aria-label="Protection des transactions" className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="grid divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
          {PROTECTION_ITEMS.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-3.5 p-5">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-background text-foreground">
                <Icon size={19} accent="var(--accent)" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-foreground">{title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{desc}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-background/60 px-5 py-2.5 text-xs text-muted-foreground">
          <span>Paiement manuel et à la livraison disponibles sur tout le Tchad.</span>
          <Link
            href="/comment-ca-marche"
            className="inline-flex items-center gap-1 font-medium text-foreground transition-colors hover:text-accent"
          >
            Voir comment fonctionne la protection
            <ArrowRightIcon size={13} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  )
}
