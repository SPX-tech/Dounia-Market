import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Mes livraisons',
  robots: { index: false, follow: false },
}

export default function LivreurLayout({ children }: { children: React.ReactNode }) {
  return children
}
