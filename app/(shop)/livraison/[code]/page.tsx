import type { Metadata } from 'next'
import { ClaimDelivery } from '@/components/delivery/claim-delivery'

export const metadata: Metadata = {
  title: 'Un colis à livrer',
  description: 'Un vendeur de Dounia Market vous confie une livraison.',
  robots: { index: false, follow: false },
}

export default async function LienLivraisonPage({ params }: { params: Promise<{ code: string }> }) {
  return <ClaimDelivery code={decodeURIComponent((await params).code)} />
}
