import type { Metadata } from 'next'
import { LegalPage, type LegalSection } from '@/components/shop/legal-page'

export const metadata: Metadata = {
  title: 'Cookies - Dounia Market',
  description: "Dounia Market utilise un seul cookie, pour vous garder connecté.",
}

const SECTIONS: LegalSection[] = [
  {
    title: 'Le cookie de connexion',
    body: [
      "Quand vous vous connectez, un cookie nommé dounia_session vous garde connecté pendant 30 jours au plus. Il disparaît quand vous vous déconnectez. Sans lui, impossible d'acheter ou de vendre.",
    ],
  },
  {
    title: 'Ce qui reste sur votre appareil',
    body: [
      "Votre panier et vos favoris sont enregistrés dans votre navigateur, pour les retrouver sans compte. Juste après une commande, votre code PIN y reste aussi jusqu'à la fermeture de l'onglet.",
      'Vous pouvez tout effacer dans les réglages de votre navigateur.',
    ],
  },
]

export default function CookiesPage() {
  return (
    <LegalPage
      title="Cookies"
      updated="24 décembre 2026"
      intro="Le site utilise un seul cookie, pour votre connexion. Aucun cookie de publicité ou de mesure d'audience."
      sections={SECTIONS}
    />
  )
}
