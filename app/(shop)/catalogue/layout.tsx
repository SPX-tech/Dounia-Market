import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Toutes les annonces',
  description:
    "Téléphones, vêtements, véhicules, maison : les annonces du moment au Tchad, à filtrer par ville, prix et état.",
}

export default function CatalogueLayout({ children }: { children: React.ReactNode }) {
  return children
}
