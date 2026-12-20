import type { Metadata } from 'next'
import Link from 'next/link'
import {
  Camera,
  CheckCircle2,
  KeyRound,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'Comment ça marche - Dounia Market',
  description:
    'Publiez en 60 secondes, négociez en direct par messagerie et finalisez vos achats avec paiement protégé et code PIN à 6 chiffres.',
}

const STEPS = [
  {
    num: '01',
    icon: Camera,
    title: 'Publiez ou trouvez votre article',
    desc: 'Les particuliers et boutiques publient leurs annonces avec photos, état, ville et prix. Les acheteurs filtrent par catégorie, budget ou mot-clé.',
  },
  {
    num: '02',
    icon: MessageSquare,
    title: 'Négociez directement dans la messagerie',
    desc: "Posez vos questions sur l'article et envoyez une offre chiffrée. Le vendeur peut accepter, refuser ou envoyer une contre-offre immédiatement.",
  },
  {
    num: '03',
    icon: ShieldCheck,
    title: 'Payez en toute tranquillité',
    desc: 'Réglez via Mobile Money / virement manuel ou optez pour le paiement à la livraison (COD). Le montant négocié est automatiquement repris au checkout.',
  },
  {
    num: '04',
    icon: KeyRound,
    title: 'Confirmez la remise avec votre code PIN',
    desc: "Un code unique à 6 chiffres est généré pour chaque commande. Communiquez-le au vendeur ou au livreur uniquement après vérification de l'article.",
  },
  {
    num: '05',
    icon: CheckCircle2,
    title: 'Fonds libérés et avis vérifiés',
    desc: 'Dès la remise confirmée, le séquestre libère les fonds sur le portefeuille du vendeur. Acheteur et vendeur peuvent ensuite déposer un avis.',
  },
]

export default function CommentCaMarchePage() {
  return (
    <div className="container-page py-12 md:py-16">
      <div className="mx-auto max-w-4xl">
        <p className="font-mono text-xs font-medium uppercase tracking-[0.08em] text-accent">
          Fonctionnement
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
          Comment ça marche
        </h1>
        <p className="mt-4 max-w-[65ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
          Un parcours simple du premier message jusqu&apos;à la remise sécurisée, conçu autant pour les achats du quotidien que pour la vente entre particuliers et boutiques.
        </p>

        <ol className="mt-10 divide-y divide-border border-y border-border">
          {STEPS.map(({ num, icon: Icon, title, desc }) => (
            <li key={num} className="grid gap-4 py-7 sm:grid-cols-[auto_1fr] sm:items-start sm:gap-6">
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm font-semibold text-muted-foreground tabular-nums">
                  {num}
                </span>
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-accent/20 bg-accent/10 text-accent">
                  <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </span>
              </div>
              <div>
                <h2 className="font-display text-lg font-bold tracking-tight text-foreground">
                  {title}
                </h2>
                <p className="mt-1.5 max-w-[65ch] text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                  {desc}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-12 flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight">
              Envie de tester dès maintenant ?
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Publiez votre première annonce gratuitement ou explorez le catalogue.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild className="bg-accent text-accent-foreground hover:bg-accent/90">
              <Link href="/devenir-vendeur">Publier une annonce</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/catalogue">Explorer le catalogue</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
