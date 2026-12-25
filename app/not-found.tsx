import Link from 'next/link'
import { NotFoundScreen } from '@/components/not-found-screen'
import { BrandMark } from '@/components/shop/brand-mark'

export default function NotFound() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      <header className="container-page py-6">
        <Link href="/" aria-label="Dounia Market, accueil" className="inline-block">
          <BrandMark />
        </Link>
      </header>
      <NotFoundScreen />
    </div>
  )
}
