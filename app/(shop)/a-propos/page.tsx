import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { MessageSquare, ShieldCheck, Store } from 'lucide-react'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'À propos - Dounia Market',
  description:
    "Découvrez Dounia Market, la marketplace qui permet aux particuliers et aux boutiques d'acheter, négocier et vendre en toute confiance.",
}

const PRINCIPLES = [
  {
    icon: Store,
    num: '01',
    title: 'Ouvert à tous',
    desc: 'Particuliers et boutiques professionnelles vendent au même endroit. Activez votre profil vendeur particulier en un clic.',
  },
  {
    icon: MessageSquare,
    num: '02',
    title: 'Prix juste et direct',
    desc: 'Discutez avec le vendeur, posez vos questions et proposez une offre ou contre-offre sans quitter la plateforme.',
  },
  {
    icon: ShieldCheck,
    num: '03',
    title: 'Transactions protégées',
    desc: 'Paiement encadré par séquestre et validation par code PIN à 6 chiffres lors de la remise en main propre ou livraison.',
  },
]

export default function AProposPage() {
  return (
    <div className="container-page py-12 md:py-16">
      <div className="mx-auto max-w-4xl">
        <p className="font-mono text-xs font-medium uppercase tracking-[0.08em] text-accent">
          À propos
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
          Une marketplace bâtie pour acheter et vendre simplement
        </h1>
        <p className="mt-4 max-w-[65ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
          Dounia Market réunit particuliers et commerçants autour d&apos;un même espace clair, rapide et sécurisé pour échanger téléphones, mode, équipement maison, véhicules et services.
        </p>

        <div className="mt-10 overflow-hidden rounded-2xl border border-border">
          <Image
            src="/assets/hero-market.jpg"
            alt="Intérieur lumineux d'une boutique partenaire Dounia Market"
            width={1200}
            height={800}
            className="aspect-[16/9] w-full object-cover"
          />
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-2 md:gap-10">
          <p className="text-base leading-relaxed text-foreground/90">
            Vendre un objet d&apos;occasion ou gérer un catalogue de boutique ne devrait pas demander des semaines de validation ni des échanges dispersés. Chaque utilisateur peut publier une annonce en 60 secondes avec photos, état précis, prix et ville de disponibilité.
          </p>
          <p className="text-base leading-relaxed text-foreground/90">
            Côté acheteur, vous parcourez des annonces réelles, filtrez par catégorie, état ou budget, puis négociez directement via la messagerie intégrée. Les fonds restent protégés jusqu&apos;à la remise confirmée par votre code PIN unique.
          </p>
        </div>

        <div className="mt-14 grid divide-y divide-border border-y border-border md:grid-cols-3 md:divide-x md:divide-y-0">
          {PRINCIPLES.map(({ icon: Icon, num, title, desc }) => (
            <div key={title} className="py-7 md:px-6 md:first:pl-0 md:last:pr-0">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-accent/20 bg-accent/10 text-accent">
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">{num}</span>
              </div>
              <h2 className="mt-4 font-display text-lg font-bold tracking-tight">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight">Prêt à commencer ?</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Explorez les annonces ou publiez votre premier article dès aujourd&apos;hui.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild className="bg-accent text-accent-foreground hover:bg-accent/90">
              <Link href="/devenir-vendeur">Publier une annonce</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/catalogue">Voir le catalogue</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
