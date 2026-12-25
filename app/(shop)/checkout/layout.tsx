import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Commander',
  robots: { index: false, follow: false },
}

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return children
}
