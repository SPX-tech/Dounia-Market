import type { Metadata } from 'next'
import Link from 'next/link'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'

export const metadata: Metadata = {
  title: 'FAQ - Dounia Market',
  description:
    "Réponses sur la publication d'annonces, la négociation par offre, les paiements manuel et COD, le séquestre et le code PIN de remise.",
}

const FAQ = [
  {
    q: 'Comment vendre un article sur Dounia Market ?',
    a: "Connectez-vous ou créez un compte, puis rendez-vous sur Publier une annonce. L'activation vendeur particulier (Tier 0) est immédiate : ajoutez vos photos, le titre, la catégorie, l'état, le prix et la ville pour publier en moins de 60 secondes.",
  },
  {
    q: 'Comment négocier le prix avec un vendeur ?',
    a: "Ouvrez une annonce et cliquez sur Contacter ou Faire une offre. La messagerie intégrée permet d'envoyer une offre, recevoir une contre-offre et accepter le prix final. Une fois l'offre acceptée, elle est appliquée automatiquement au panier et au checkout.",
  },
  {
    q: 'Quels modes de paiement sont disponibles ?',
    a: 'Les modes actifs sont chargés en direct au moment du paiement : actuellement le virement / Mobile Money (validation manuelle) et le paiement à la livraison (COD).',
  },
  {
    q: 'À quoi sert le code PIN à 6 chiffres ?',
    a: "À chaque commande, un code unique à 6 chiffres est remis à l'acheteur. Il sert de preuve lors du retrait ou de la livraison : ne le donnez qu'après avoir vérifié que l'article correspond à l'annonce.",
  },
  {
    q: 'Que faire en cas de problème ou de litige ?',
    a: "Si un article n'est pas conforme ou n'a pas été remis, ne partagez pas votre code PIN et ouvrez un litige depuis la page de votre commande. Notre équipe examine les échanges et arbitre la libération ou le remboursement des fonds.",
  },
  {
    q: 'Quelle est la différence entre vendeur particulier et boutique vérifiée ?',
    a: 'Tout le monde peut vendre immédiatement en Tier 0 (particulier). Les commerçants peuvent ensuite demander une vérification professionnelle (Tier 1 ou Tier 2) pour afficher le badge vérifié et bénéficier de plafonds étendus.',
  },
  {
    q: 'Comment suivre mes commandes et mes échanges ?',
    a: "Vos conversations et offres en cours se trouvent dans l'onglet Messages. Le suivi de chaque commande et sous-commande est disponible dans Mon compte ou sur la page Suivi.",
  },
]

export default function FaqPage() {
  return (
    <div className="container-page py-12 md:py-16">
      <div className="mx-auto max-w-3xl">
        <p className="font-mono text-xs font-medium uppercase tracking-[0.08em] text-accent">
          Aide
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
          Questions fréquentes
        </h1>
        <p className="mt-4 max-w-[65ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
          Tout ce qu&apos;il faut savoir pour acheter, négocier et vendre en toute sécurité sur Dounia Market.
        </p>

        <Accordion type="single" collapsible className="mt-10 divide-y divide-border border-y border-border">
          {FAQ.map((item, i) => (
            <AccordionItem key={i} value={`item-${i}`} className="border-0">
              <AccordionTrigger className="py-5 text-left text-[15px] font-semibold text-foreground hover:no-underline">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="pb-5 text-sm leading-relaxed text-muted-foreground">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        <p className="mt-8 text-sm text-muted-foreground">
          Une autre question ?{' '}
          <Link href="/contact" className="font-semibold text-accent hover:underline">
            Contactez le support
          </Link>
          .
        </p>
      </div>
    </div>
  )
}
