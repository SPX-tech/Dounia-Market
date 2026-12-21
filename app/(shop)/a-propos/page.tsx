import type { Metadata } from 'next'
import Link from 'next/link'
import {
  MerchantStoreIcon,
  ShieldProtectionIcon,
  SmsMessageIcon,
} from '@/components/icons'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'À propos - Dounia Market',
  description:
    "Découvrez Dounia Market, la marketplace qui permet aux particuliers et aux boutiques au Tchad d'acheter, négocier et vendre en toute confiance.",
}

const PRINCIPLES = [
  {
    icon: MerchantStoreIcon,
    title: 'Ouvert à tous',
    desc: 'Particuliers et boutiques professionnelles vendent au même endroit. Activez votre profil vendeur particulier en un clic.',
  },
  {
    icon: SmsMessageIcon,
    title: 'Prix juste et direct',
    desc: 'Discutez avec le vendeur, posez vos questions et proposez une offre ou contre-offre sans quitter la plateforme.',
  },
  {
    icon: ShieldProtectionIcon,
    title: 'Transactions protégées',
    desc: 'Paiement encadré par séquestre et validation par code PIN à 6 chiffres lors de la remise en main propre ou livraison.',
  },
]

export default function AProposPage() {
  return (
    <div className="container-page py-8 md:py-12">
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="border-b border-border pb-6">
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-foreground sm:text-3xl">
            À propos de Dounia Market
          </h1>
          <p className="mt-2.5 max-w-[65ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
            Dounia Market réunit particuliers et commerçants au Tchad autour d&apos;un espace direct, rapide et sécurisé pour acheter et vendre téléphones, mode, équipement maison, véhicules et services.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 md:gap-8">
          <p className="text-sm leading-relaxed text-foreground/90 sm:text-[15px]">
            Vendre un article d&apos;occasion ou gérer le stock d&apos;une boutique ne devrait pas demander des semaines de validation ni des échanges dispersés. Chaque utilisateur publie une annonce en moins d&apos;une minute avec photos, état précis, prix et ville de disponibilité.
          </p>
          <p className="text-sm leading-relaxed text-foreground/90 sm:text-[15px]">
            Côté acheteur, vous parcourez des annonces vérifiables à N&apos;Djamena, Moundou, Sarh et Abéché, filtrez par catégorie, état ou budget, puis négociez directement via la messagerie intégrée. Les fonds restent protégés jusqu&apos;à la remise confirmée par votre code PIN unique.
          </p>
        </div>

        <div className="grid divide-y divide-border overflow-hidden rounded-xl border border-border bg-card md:grid-cols-3 md:divide-x md:divide-y-0">
          {PRINCIPLES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="p-5 sm:p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-background text-foreground">
                <Icon size={20} accent="var(--accent)" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-base font-semibold tracking-[-0.015em] text-foreground">{title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{desc}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.015em]">Prêt à commencer ?</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Explorez les annonces ou publiez votre premier article dès aujourd&apos;hui.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button asChild className="h-9 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-accent/90">
              <Link href="/devenir-vendeur">Déposer une annonce</Link>
            </Button>
            <Button asChild variant="outline" className="h-9 rounded-lg border-border bg-background px-4 text-sm">
              <Link href="/catalogue">Voir le catalogue</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
