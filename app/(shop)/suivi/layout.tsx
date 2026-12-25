import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Suivre une commande',
  robots: { index: false, follow: false },
}

export default function SuiviLayout({ children }: { children: React.ReactNode }) {
  return children
}
