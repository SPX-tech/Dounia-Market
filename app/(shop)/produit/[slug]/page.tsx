import { cache } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { buildUpstreamV2Url } from '@/lib/v2/server'
import type { ListingDetail, ListingPage } from '@/lib/v2/types'
import { ProductGallery } from '@/components/shop/product-gallery'
import { BuyBox } from '@/components/shop/buy-box'
import { ProductCard } from '@/components/shop/product-card'

interface PageProps {
  params: Promise<{ slug: string }>
}

const fetchListingSSR = cache(async (slug: string): Promise<ListingDetail | null> => {
  try {
    const res = await fetch(buildUpstreamV2Url(`listings/${encodeURIComponent(slug)}`), {
      cache: 'no-store',
    })
    if (!res.ok) return null
    return (await res.json()) as ListingDetail
  } catch {
    return null
  }
})

async function fetchRelatedSSR(categoryId: string, excludeId: string) {
  try {
    const qs = new URLSearchParams({
      category_id: categoryId,
      status: 'active',
      limit: '5',
      offset: '0',
    }).toString()
    const res = await fetch(buildUpstreamV2Url('listings', `?${qs}`), {
      cache: 'no-store',
    })
    if (!res.ok) return []
    const page = (await res.json()) as ListingPage
    return (page.items ?? []).filter((item) => item.id !== excludeId).slice(0, 4)
  } catch {
    return []
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const listing = await fetchListingSSR(slug)
  if (!listing) {
    return { title: 'Annonce introuvable - Dounia Market' }
  }
  const description =
    listing.description?.slice(0, 160) ||
    `Achetez ${listing.title} sur Dounia Market (${listing.city}).`
  const primaryImage =
    listing.media?.find((m) => m.is_primary)?.public_url || listing.media?.[0]?.public_url

  return {
    title: `${listing.title} - Dounia Market`,
    description,
    openGraph: {
      title: listing.title,
      description,
      images: primaryImage ? [primaryImage] : [],
    },
  }
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params
  const listing = await fetchListingSSR(slug)
  if (!listing) notFound()

  const images = (listing.media ?? [])
    .slice()
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)
    .map((m) => m.public_url)
    .filter(Boolean)

  const related = listing.category_id
    ? await fetchRelatedSSR(listing.category_id, listing.id)
    : []

  return (
    <div className="container-page py-10 md:py-14">
      <nav className="text-sm text-muted-foreground">
        <Link href="/catalogue" className="hover:text-foreground">
          Catalogue
        </Link>
        {listing.category && (
          <>
            <span className="px-2">/</span>
            <Link
              href={`/categories/${encodeURIComponent(listing.category.slug)}`}
              className="hover:text-foreground"
            >
              {listing.category.name}
            </Link>
          </>
        )}
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-14">
        <ProductGallery images={images} title={listing.title} />
        <BuyBox listing={listing} />
      </div>

      {listing.description && (
        <section className="mt-12 max-w-3xl">
          <h2 className="font-display text-xl font-bold tracking-tight">Description</h2>
          <p className="mt-4 whitespace-pre-line leading-relaxed text-muted-foreground">
            {listing.description}
          </p>
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-2xl font-bold tracking-tight">Annonces similaires</h2>
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} listing={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
