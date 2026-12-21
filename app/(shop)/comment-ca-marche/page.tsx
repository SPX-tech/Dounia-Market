import type { Metadata } from 'next'
import Link from 'next/link'
import {
  CameraMediaIcon,
  PasswordPinIcon,
  ShieldProtectionIcon,
  SmsMessageIcon,
  StatusSuccessIcon,
} from '@/components/icons'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'Comment ça marche - Dounia Market',
  description:
    'Publiez en moins d’une minute, négociez en direct par messagerie et finalisez vos achats avec paiement protégé et code PIN à 6 chiffres.',
}

const STEPS = [
  {
    num: '01',
    icon: CameraMediaIcon,
    title: 'Publiez ou trouvez votre article',
    desc: 'Les particuliers et boutiques publient leurs annonces avec photos, état, ville et prix. Les acheteurs filtrent par catégorie, budget ou mot-clé.',
  },
  {
    num: '02',
    icon: SmsMessageIcon,
    title: 'Négociez directement dans la messagerie',
    desc: "Posez vos questions sur l'article et envoyez une offre chiffrée. Le vendeur peut accepter, refuser ou envoyer une contre-offre immédiatement.",
  },
  {
    num: '03',
    icon: ShieldProtectionIcon,
    title: 'Payez en toute tranquillité',
    desc: 'Réglez par paiement manuel ou à la livraison (COD). Le montant négocié est automatiquement repris au passage de commande.',
  },
  {
    num: '04',
    icon: PasswordPinIcon,
    title: 'Confirmez la remise avec votre code PIN',
    desc: "Un code unique à 6 chiffres est généré pour chaque commande. Communiquez-le au vendeur ou au livreur uniquement après vérification de l'article.",
  },
  {
    num: '05',
    icon: StatusSuccessIcon,
    title: 'Fonds libérés et avis vérifiés',
    desc: 'Dès la remise confirmée, le séquestre libère les fonds sur le portefeuille du vendeur. Acheteur et vendeur peuvent ensuite déposer un avis.',
  },
]

export default function CommentCaMarchePage() {
  return (
    <div className="container-page py-8 md:py-12">
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="border-b border-border pb-6">
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-foreground sm:text-3xl">
            Comment ça marche
          </h1>
          <p className="mt-2.5 max-w-[65ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
            Un parcours simple du premier message jusqu&apos;à la remise sécurisée, conçu pour les achats et ventes du quotidien au Tchad.
          </p>
        </div>

        <ol className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {STEPS.map(({ num, icon: Icon, title, desc }) => (
            <li key={num} className="grid gap-4 p-5 sm:grid-cols-[auto_1fr] sm:items-start sm:gap-5 sm:p-6">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
                  {num}
                </span>
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-background text-foreground">
                  <Icon size={20} accent="var(--accent)" aria-hidden="true" />
                </span>
              </div>
              <div>
                <h2 className="text-base font-semibold tracking-[-0.015em] text-foreground">
                  {title}
                </h2>
                <p className="mt-1 max-w-[65ch] text-sm leading-relaxed text-muted-foreground">
                  {desc}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.015em]">
              Envie de commencer ?
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Publiez votre première annonce gratuitement ou explorez le catalogue.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button asChild className="h-9 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-accent/90">
              <Link href="/devenir-vendeur">Déposer une annonce</Link>
            </Button>
            <Button asChild variant="outline" className="h-9 rounded-lg border-border bg-background px-4 text-sm">
              <Link href="/catalogue">Explorer le catalogue</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
