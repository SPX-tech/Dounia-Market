import { SiteHeader } from '@/components/shop/site-header'
import { SiteFooter } from '@/components/shop/site-footer'
import { CartDrawer } from '@/components/shop/cart-drawer'
import { MobileBottomNav } from '@/components/shop/mobile-bottom-nav'

const site = (process.env.NEXT_PUBLIC_SITE_URL || 'https://douniamarket.com').replace(/\/$/, '')

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${site}/#organization`,
      name: 'Dounia Market',
      url: site,
      logo: `${site}/logo-icon.svg`,
      description:
        "Dounia Market est une marketplace d'achat et de vente entre particuliers et boutiques avec messagerie, offres et paiement protégé par code PIN.",
    },
    {
      '@type': 'WebSite',
      '@id': `${site}/#website`,
      name: 'Dounia Market',
      url: site,
      inLanguage: 'fr',
      publisher: { '@id': `${site}/#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: `${site}/catalogue?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
  ],
}

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SiteHeader />
      <main className="flex-1 pb-20 md:pb-0">{children}</main>
      <SiteFooter />
      <MobileBottomNav />
      <CartDrawer />
    </div>
  )
}
