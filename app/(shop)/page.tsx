import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import {
  Armchair,
  ArrowRight,
  Baby,
  Camera,
  Car,
  Cpu,
  Dumbbell,
  KeyRound,
  MessageSquare,
  PlusCircle,
  ShieldCheck,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FeaturedProducts } from '@/components/home/featured-products'
import { HeroSearch } from '@/components/home/hero-search'
import { buildUpstreamV2Url } from '@/lib/v2/server'
import type { Category, ListCategoriesOutputBody } from '@/lib/v2/types'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Dounia Market - Achetez, négociez et vendez en toute confiance',
  description:
    'Marketplace d\'achat et de vente entre particuliers et boutiques. Publiez en 60 secondes, négociez en direct et finalisez vos achats avec paiement protégé par code PIN.',
}

const FALLBACK_CATEGORIES: Array<{ slug: string; name: string }> = [
  { slug: 'electronics', name: 'Électronique' },
  { slug: 'phones', name: 'Téléphones & Tablettes' },
  { slug: 'fashion', name: 'Mode & Vêtements' },
  { slug: 'home', name: 'Maison & Jardin' },
  { slug: 'vehicles', name: 'Véhicules' },
  { slug: 'beauty', name: 'Beauté & Santé' },
  { slug: 'baby-kids', name: 'Bébé & Enfants' },
  { slug: 'sports', name: 'Sports & Loisirs' },
  { slug: 'food-grocery', name: 'Alimentation & Épicerie' },
  { slug: 'services', name: 'Services' },
]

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

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  electronics: Cpu,
  phones: Smartphone,
  fashion: Shirt,
  home: Armchair,
  vehicles: Car,
  beauty: Sparkles,
  'baby-kids': Baby,
  sports: Dumbbell,
  'food-grocery': ShoppingBasket,
  services: Wrench,
}

const SHORT_PILL_LABELS: Record<string, string> = {
  electronics: 'Électronique',
  phones: 'Téléphones',
  fashion: 'Mode',
  home: 'Maison',
  vehicles: 'Véhicules',
  beauty: 'Beauté',
  'baby-kids': 'Bébé',
  sports: 'Sports',
  'food-grocery': 'Alimentation',
  services: 'Services',
}

const VISUAL_CATEGORIES = [
  {
    slug: 'phones',
    title: 'Téléphones & Tablettes',
    subtitle: 'Neufs et vérifiés',
    image: '/assets/cat-phones.jpg',
    alt: 'Smartphone moderne sur fond sobre',
    imgClass: 'object-[center_35%]',
  },
  {
    slug: 'fashion',
    title: 'Mode & Vêtements',
    subtitle: 'Pièces et boutiques',
    image: '/assets/cat-fashion.jpg',
    alt: 'Boutique lumineuse présentant vêtements en lin et accessoires en cuir',
    imgClass: 'object-center',
  },
  {
    slug: 'home',
    title: 'Maison & Jardin',
    subtitle: 'Mobilier et déco',
    image: '/assets/cat-home.jpg',
    alt: 'Salon lumineux avec fauteuil en rotin et table en bois',
    imgClass: 'object-center',
  },
  {
    slug: 'vehicles',
    title: 'Véhicules',
    subtitle: 'Auto, moto et 4x4',
    image: '/assets/cat-vehicles.jpg',
    alt: 'SUV blanc sur une piste ensoleillée',
    imgClass: 'object-center',
  },
]

const STEPS = [
  {
    num: '01',
    icon: Camera,
    title: 'Publiez en 60s',
    desc: 'Photos, état, prix et ville. Activez votre profil vendeur particulier en un clic, sans attente de validation.',
  },
  {
    num: '02',
    icon: MessageSquare,
    title: 'Négociez en direct',
    desc: 'Discutez avec le vendeur et envoyez une offre chiffrée. Les offres acceptées s\'appliquent automatiquement au panier.',
  },
  {
    num: '03',
    icon: ShieldCheck,
    title: 'Paiement protégé par code PIN',
    desc: 'Vos fonds restent sous séquestre jusqu\'à la remise confirmée par un code unique à 6 chiffres.',
  },
]

async function fetchLiveCategories(): Promise<Array<{ slug: string; name: string }>> {
  try {
    const res = await fetch(buildUpstreamV2Url('categories'), {
      next: { revalidate: 300 },
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) return FALLBACK_CATEGORIES
    const data = (await res.json()) as ListCategoriesOutputBody
    const active = (data.items ?? []).filter((c: Category) => c.is_active && c.slug)
    if (active.length === 0) return FALLBACK_CATEGORIES
    return active.map((c) => ({
      slug: c.slug,
      name: CATEGORY_LABELS_FR[c.slug] ?? c.name,
    }))
  } catch {
    return FALLBACK_CATEGORIES
  }
}

export default async function HomePage() {
  const categories = await fetchLiveCategories()
  const quickPills = ['phones', 'fashion', 'home', 'vehicles', 'electronics']
    .map((slug) => categories.find((c) => c.slug === slug))
    .filter((c): c is { slug: string; name: string } => Boolean(c))

  return (
    <div className="container-page flex flex-col gap-12 py-5 md:gap-16 md:py-7">
      {/* Asymmetric 60/40 search-first editorial hero */}
      <section className="grid min-w-0 items-stretch gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-10">
        <div className="flex min-w-0 flex-col justify-center gap-4 sm:gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-accent">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              Particuliers &amp; boutiques
            </span>
            <span className="hidden h-3 w-px bg-border sm:inline-block" aria-hidden="true" />
            <span className="hidden text-xs text-muted-foreground sm:inline-block">
              Achat protégé par code PIN
            </span>
          </div>

          <div className="space-y-3">
            <h1 className="font-display text-[2rem] font-extrabold leading-[1.08] tracking-[-0.025em] text-foreground sm:text-5xl lg:text-[3.15rem]">
              Achetez, négociez et vendez en toute confiance
            </h1>
            <p className="max-w-[54ch] text-sm leading-relaxed text-muted-foreground sm:text-[16px]">
              Téléphones, mode, maison, véhicules et services : échangez en direct avec des vendeurs particuliers et des boutiques locales, avec remise sécurisée par code à 6 chiffres.
            </p>
          </div>

          <HeroSearch />

          <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
            <Button
              asChild
              size="lg"
              className="w-full bg-accent font-semibold text-accent-foreground hover:bg-accent/90 sm:w-auto"
            >
              <Link href="/devenir-vendeur">
                <PlusCircle className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                Publier une annonce
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="w-full border-border bg-card font-medium text-foreground hover:bg-secondary sm:w-auto"
            >
              <Link href="/catalogue">
                Explorer le catalogue
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <div className="flex w-full min-w-0 max-w-full items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
              Populaire :
            </span>
            {quickPills.map((cat) => (
              <Link
                key={cat.slug}
                href={`/catalogue?cat=${encodeURIComponent(cat.slug)}`}
                className="shrink-0 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground/85 transition-colors hover:border-accent/50 hover:text-accent"
              >
                {SHORT_PILL_LABELS[cat.slug] ?? cat.name}
              </Link>
            ))}
          </div>
        </div>

        {/* Right 40%: real sunlit photography + 1px hairline protection strip */}
        <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card">
          <div className="relative min-h-[220px] flex-1 overflow-hidden bg-secondary sm:min-h-[300px] lg:min-h-[330px]">
            <Image
              src="/assets/hero-market.jpg"
              alt="Boutique lumineuse réunissant vêtements, décoration et objets du quotidien"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover object-center"
            />
          </div>
          <div className="grid grid-cols-3 divide-x divide-border border-t border-border bg-card">
            <div className="px-3 py-3 sm:px-4">
              <div className="flex items-center gap-1.5 text-accent">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em]">
                  Séquestre
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-foreground">Fonds bloqués</p>
            </div>
            <div className="px-3 py-3 sm:px-4">
              <div className="flex items-center gap-1.5 text-accent">
                <KeyRound className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] tabular-nums">
                  PIN 6 chiffres
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-foreground">Remise validée</p>
            </div>
            <div className="px-3 py-3 sm:px-4">
              <div className="flex items-center gap-1.5 text-accent">
                <MessageSquare className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em]">
                  Offres
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-foreground">Prix négociable</p>
            </div>
          </div>
        </div>
      </section>

      {/* Curated category discovery: 4 editorial photo tiles + all 10 live Go v2 categories */}
      <section className="space-y-6">
        <div className="flex items-end justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
              Catégories
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-[2rem]">
              Parcourir par univers
            </h2>
          </div>
          <Link
            href="/catalogue"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
          >
            Tout voir
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {VISUAL_CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              href={`/catalogue?cat=${encodeURIComponent(cat.slug)}`}
              className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-accent/50"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-secondary">
                <Image
                  src={cat.image}
                  alt={cat.alt}
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className={`object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${cat.imgClass}`}
                />
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-border px-3.5 py-2.5 sm:px-4 sm:py-3">
                <div className="min-w-0">
                  <p className="font-display text-[13px] font-bold leading-tight text-foreground sm:truncate sm:text-sm">
                    {cat.title}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground sm:text-xs">
                    {cat.subtitle}
                  </p>
                </div>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-accent"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </div>
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.slug] ?? ShoppingBasket
            return (
              <Link
                key={cat.slug}
                href={`/catalogue?cat=${encodeURIComponent(cat.slug)}`}
                className="group inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:border-accent/50 hover:text-accent sm:text-sm"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center text-muted-foreground transition-colors group-hover:text-accent">
                  <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </span>
                {cat.name}
              </Link>
            )
          })}
        </div>
      </section>

      {/* Live listings with designed launch empty state */}
      <section className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
              En direct
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-[2rem]">
              Annonces récentes
            </h2>
          </div>
          <Link
            href="/catalogue"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
          >
            Tout le catalogue
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
        <FeaturedProducts />
      </section>

      {/* 1px hairline 3-step horizontal editorial band (no identical shadow cards) */}
      <section className="space-y-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-accent">
              Confiance intégrée
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-[2rem]">
              Vendre et acheter sans risque
            </h2>
          </div>
          <Link
            href="/comment-ca-marche"
            className="text-sm font-semibold text-foreground underline underline-offset-4 transition-colors hover:text-accent"
          >
            Voir le détail du processus
          </Link>
        </div>

        <div className="grid divide-y divide-border border-y border-border md:grid-cols-3 md:divide-x md:divide-y-0">
          {STEPS.map(({ num, icon: Icon, title, desc }) => (
            <div key={num} className="flex flex-col gap-3 py-7 md:px-7 md:first:pl-0 md:last:pr-0">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-accent/20 bg-accent/10 text-accent">
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="font-mono text-sm font-medium text-muted-foreground tabular-nums">
                  {num}
                </span>
              </div>
              <h3 className="font-display text-lg font-bold tracking-[-0.02em] text-foreground">
                {title}
              </h3>
              <p className="max-w-[38ch] text-sm leading-relaxed text-muted-foreground">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Clean seller conversion strip (individuals AND merchants) */}
      <section className="flex flex-col justify-between gap-6 rounded-2xl border border-border bg-card px-6 py-8 sm:px-10 sm:py-10 lg:flex-row lg:items-center">
        <div className="max-w-xl space-y-2">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-accent">
            Vendeurs particuliers &amp; boutiques
          </p>
          <h2 className="font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl">
            Transformez vos articles inutilisés ou votre stock en ventes réelles
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            Activez gratuitement votre espace vendeur particulier (Tier 0) en un clic, ou demandez la vérification boutique pour afficher le badge vérifié et augmenter vos plafonds.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <Button
            asChild
            size="lg"
            className="bg-accent font-semibold text-accent-foreground hover:bg-accent/90"
          >
            <Link href="/devenir-vendeur">
              Vendre un article
              <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="border-border bg-background">
            <Link href="/comment-ca-marche">Comment ça marche</Link>
          </Button>
        </div>
      </section>
    </div>
  )
}
