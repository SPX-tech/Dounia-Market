import type { Metadata } from 'next'
import { SellerShell } from '@/components/merchant/seller-shell'

export const metadata: Metadata = {
  title: 'Espace vendeur',
  robots: { index: false, follow: false },
}

export default function MerchantLayout({ children }: { children: React.ReactNode }) {
  return <SellerShell>{children}</SellerShell>
}
