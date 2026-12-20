import Link from 'next/link'
import { KeyRound, Mail, MessageSquare, ShieldCheck } from 'lucide-react'

const COLS = [
  {
    title: 'Marketplace',
    links: [
      { href: '/catalogue', label: 'Catalogue' },
      { href: '/devenir-vendeur', label: 'Publier une annonce' },
      { href: '/messages', label: 'Messages et offres' },
      { href: '/favoris', label: 'Favoris' },
      { href: '/compte', label: 'Mon compte' },
    ],
  },
  {
    title: 'Aide & Protection',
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

const REASSURANCE = [
  {
    icon: ShieldCheck,
    title: 'Paiement sous séquestre',
    desc: "Fonds conservés jusqu'à validation de la remise",
  },
  {
    icon: KeyRound,
    title: 'Remise par code PIN',
    desc: 'Code unique à 6 chiffres pour libérer le vendeur',
  },
  {
    icon: MessageSquare,
    title: 'Négociation en direct',
    desc: 'Chat intégré, offres et contre-offres instantanées',
  },
]

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="border-b border-border bg-background">
        <div className="container-page grid divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
          {REASSURANCE.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-center gap-3.5 py-5 md:px-6 md:first:pl-0 md:last:pr-0">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-accent/20 bg-accent/10 text-accent">
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">{title}</p>
                <p className="text-xs text-muted-foreground">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="container-page grid gap-9 py-10 md:grid-cols-[1.45fr_1fr_1fr_1fr]">
        <div className="max-w-sm">
          <Link href="/" className="flex items-center" aria-label="Dounia Market, accueil">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="Dounia Market" className="h-8 w-auto" />
          </Link>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Achetez, négociez et vendez entre particuliers et boutiques. Paiement manuel ou à la livraison, suivi clair et protection par code PIN à chaque transaction.
          </p>
          <a
            href="mailto:support@douniamarket.com"
            className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-foreground transition-colors hover:text-accent"
          >
            <Mail className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
            support@douniamarket.com
          </a>
        </div>
        {COLS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              {col.title}
            </h2>
            <div className="mt-4 flex flex-col gap-3 text-sm">
              {col.links.map((l) => (
                <Link key={l.href} href={l.href} className="text-foreground/80 transition-colors hover:text-accent">
                  {l.label}
                </Link>
              ))}
            </div>
          </nav>
        ))}
      </div>

      <div className="border-t border-border">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Dounia Market. Tous droits réservés.</p>
          <p>Achats et ventes protégés entre particuliers et boutiques.</p>
        </div>
      </div>
    </footer>
  )
}
