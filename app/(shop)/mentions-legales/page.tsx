import type { Metadata } from 'next'
import { LegalPage, type LegalSection } from '@/components/shop/legal-page'

export const metadata: Metadata = {
  title: 'Mentions légales - Dounia Market',
  description: "Informations sur l'éditeur du site Dounia Market.",
}

const SECTIONS: LegalSection[] = [
  {
    title: 'Éditeur du site',
    body: [
      'Le site douniamarket.com est édité par Dounia Market Tchad, dont la direction est responsable de la publication.',
    ],
  },
  {
    title: 'Hébergement',
    body: ['Le site est hébergé par un prestataire technique tiers.'],
  },
  {
    title: 'Contenus',
    body: [
      "Les textes et les photos d'une annonce appartiennent à la personne qui l'a publiée, qui en est responsable. Le nom, le logo et le reste du site ne peuvent pas être repris sans autorisation.",
      'Un contenu vous semble illégal ou utilise vos photos sans accord ? Signalez-le depuis la page de l’annonce ou écrivez-nous.',
    ],
  },
]

export default function MentionsLegalesPage() {
  return <LegalPage title="Mentions légales" updated="24 décembre 2026" sections={SECTIONS} />
}
