import Link from 'next/link'
import { MailEnvelopeIcon } from '@/components/icons'
import { BrandMark } from './brand-mark'

const COLS = [
  {
    title: 'Marketplace',
    links: [
      { href: '/catalogue', label: 'Catalogue' },
      { href: '/devenir-vendeur', label: 'Déposer une annonce' },
      { href: '/messages', label: 'Messages et offres' },
      { href: '/favoris', label: 'Favoris' },
      { href: '/compte', label: 'Mon compte' },
    ],
  },
  {
    title: 'Aide et protection',
    links: [
      { href: '/comment-ca-marche', label: 'Comment ça marche' },
      { href: '/suivi', label: 'Suivre une commande' },
      { href: '/faq', label: 'FAQ et garanties' },
      { href: '/contact', label: 'Contact et support' },
      { href: '/a-propos', label: 'À propos' },
    ],
  },
  {
    title: 'Légal',
    links: [
      { href: '/conditions', label: 'Conditions générales' },
      { href: '/confidentialite', label: 'Confidentialité' },
      { href: '/cookies', label: 'Cookies' },
      { href: '/mentions-legales', label: 'Mentions légales' },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="mt-8 border-t border-border/70 bg-background">
      <div className="container-page grid gap-8 py-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-xs">
          <Link href="/" className="inline-flex items-center" aria-label="Dounia Market, accueil">
            <BrandMark />
          </Link>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Marketplace d&apos;achat et de vente entre particuliers et boutiques au Tchad. Paiement manuel ou à la livraison, protégé par code PIN.
          </p>
          <a
            href="mailto:support@douniamarket.com"
            className="mt-3.5 inline-flex items-center gap-2 text-xs font-medium text-foreground transition-colors hover:text-accent sm:text-sm"
          >
            <MailEnvelopeIcon size={16} accent="var(--accent)" aria-hidden="true" />
            support@douniamarket.com
          </a>
        </div>
        {COLS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="text-xs font-semibold text-foreground">{col.title}</h2>
            <div className="mt-3 flex flex-col gap-2.5 text-xs sm:text-sm">
              {col.links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  prefetch={
                    l.href === '/compte' ||
                    l.href === '/messages' ||
                    l.href === '/favoris' ||
                    l.href === '/devenir-vendeur'
                      ? false
                      : undefined
                  }
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </nav>
        ))}
      </div>

      <div className="border-t border-border/70">
        <div className="container-page flex flex-col gap-1.5 py-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Dounia Market. Tous droits réservés.</p>
          <p>N&apos;Djamena · Moundou · Sarh · Abéché</p>
        </div>
      </div>
    </footer>
  )
}
