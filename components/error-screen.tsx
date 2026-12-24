import Link from 'next/link'
import { Button } from '@/components/ui/button'

/** Shown when a page fails to load. The cause is in the server log. */
export function ErrorScreen({ retry }: { retry: () => void }) {
  return (
    <div className="container-page flex min-h-[60dvh] flex-col items-start justify-center py-16">
      <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Cette page ne s'affiche pas</h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        Le problème vient de nous ou de votre connexion, et il est souvent passager. Réessayez dans un instant.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button onClick={retry}>Réessayer</Button>
        <Button asChild variant="outline">
          <Link href="/catalogue">Parcourir le catalogue</Link>
        </Button>
      </div>
    </div>
  )
}
