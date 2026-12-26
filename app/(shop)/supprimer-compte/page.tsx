import type { Metadata } from 'next'
import { LegalPage, type LegalSection } from '@/components/shop/legal-page'

export const metadata: Metadata = {
  title: 'Supprimer mon compte',
  description: 'Comment supprimer votre compte Dounia Market, ce qui est effacé et ce qui est gardé.',
}

const SECTIONS: LegalSection[] = [
  {
    title: 'Comment faire',
    body: [
      'Connectez-vous, ouvrez « Profil et sécurité », puis « Supprimer mon compte » tout en bas. Votre mot de passe vous sera demandé.',
      "Si vous ne pouvez plus vous connecter, écrivez-nous depuis l'adresse e-mail ou le numéro de votre compte.",
    ],
  },
  {
    title: 'Ce qui est effacé tout de suite',
    body: [
      'Votre nom, votre e-mail, votre téléphone, votre mot de passe et vos adresses.',
      'Vos annonces et leurs photos, votre boutique, vos favoris, votre panier, vos recherches et vos notifications.',
    ],
  },
  {
    title: 'Ce qui est gardé, sans votre nom',
    body: [
      'Les commandes et les paiements terminés, comme preuve des ventes. De votre adresse, seuls la ville et le pays restent. De vos retraits, seuls les 4 derniers chiffres du compte restent.',
      "Les messages que vous avez envoyés restent visibles pour l'autre personne, et les avis que vous avez écrits restent publics. Votre nom y est remplacé par « Compte supprimé ».",
      "Un message envoyé au support et resté sans réponse est gardé jusqu'à ce qu'il soit traité.",
    ],
  },
  {
    title: 'Quand il faut attendre',
    body: [
      'La suppression est possible quand plus rien n’est en cours : achat, vente, livraison, retour, remboursement ou retrait. Un vendeur attend aussi 7 jours après sa dernière vente, le temps pendant lequel un article peut être rendu, et 7 jours après avoir refusé un retour.',
      "S'il vous reste de l'argent sur votre compte vendeur, retirez-le d'abord.",
    ],
  },
]

export default function SupprimerComptePage() {
  return (
    <LegalPage
      title="Supprimer mon compte"
      updated="26 décembre 2026"
      action={{ href: '/compte/profil#supprimer', label: 'Ouvrir mon profil' }}
      sections={SECTIONS}
    />
  )
}
