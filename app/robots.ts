import type { MetadataRoute } from 'next'
import { SITE_URL as site } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/livreur', '/livraison', '/compte', '/auth', '/checkout', '/panier', '/favoris', '/suivi', '/api'],
    },
    sitemap: `${site}/sitemap.xml`,
  }
}
