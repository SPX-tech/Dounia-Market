import type { MetadataRoute } from 'next'
import { buildUpstreamV2Url } from '@/lib/v2/server'
import type { ListCategoriesOutputBody, ListingPage } from '@/lib/v2/types'

const site = (process.env.NEXT_PUBLIC_SITE_URL || 'https://douniamarket.com').replace(/\/$/, '')

const STATIC = [
  '',
  '/catalogue',
  '/devenir-vendeur',
  '/comment-ca-marche',
  '/a-propos',
  '/contact',
  '/faq',
  '/conditions',
  '/confidentialite',
  '/cookies',
  '/mentions-legales',
  '/supprimer-compte',
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base: MetadataRoute.Sitemap = STATIC.map((path) => ({
    url: `${site}${path}`,
    changeFrequency: 'weekly',
    priority: path === '' ? 1 : 0.7,
  }))

  try {
    const [catRes, listingRes] = await Promise.allSettled([
      fetch(buildUpstreamV2Url('categories'), { next: { revalidate: 300 } }),
      fetch(buildUpstreamV2Url('listings', '?status=active&limit=100'), { next: { revalidate: 300 } }),
    ])

    const dynamicEntries: MetadataRoute.Sitemap = []

    if (catRes.status === 'fulfilled' && catRes.value.ok) {
      const catData = (await catRes.value.json()) as ListCategoriesOutputBody
      for (const category of catData.items ?? []) {
        if (category.slug) {
          dynamicEntries.push({
            url: `${site}/categories/${encodeURIComponent(category.slug)}`,
            changeFrequency: 'weekly',
            priority: 0.7,
          })
        }
      }
    }

    if (listingRes.status === 'fulfilled' && listingRes.value.ok) {
      const listingData = (await listingRes.value.json()) as ListingPage
      for (const item of listingData.items ?? []) {
        if (item.slug) {
          dynamicEntries.push({
            url: `${site}/produit/${encodeURIComponent(item.slug)}`,
            changeFrequency: 'weekly',
            priority: 0.6,
          })
        }
      }
    }

    return [...base, ...dynamicEntries]
  } catch {
    return base
  }
}
