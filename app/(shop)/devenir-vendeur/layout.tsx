import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Vendre un article',
  description:
    "Ouvrez votre espace vendeur en une minute, sans frais. Vous fixez le prix et la livraison, et vous êtes payé à la remise.",
}

export default function DevenirVendeurLayout({ children }: { children: React.ReactNode }) {
  return children
}
