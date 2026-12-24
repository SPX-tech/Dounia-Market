import Link from 'next/link'
import { Button } from '@/components/ui/button'

export function NotFoundScreen() {
  return (
    <div className="container-page flex min-h-[60dvh] flex-col items-start justify-center py-16">
      <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Page introuvable</h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        L&apos;adresse est incorrecte, ou l&apos;annonce a été vendue ou retirée.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button asChild>
          <Link href="/catalogue">Parcourir le catalogue</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Retour à l&apos;accueil</Link>
        </Button>
      </div>
    </div>
  )
}
