'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2 } from '@/components/icons'
import { v2Deliveries } from '@/lib/v2/client'
import { useAuth } from '@/stores/auth'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

/** What a courier sees when they open the link a seller sent them. */
export function ClaimDelivery({ code }: { code: string }) {
  const router = useRouter()
  const status = useAuth((s) => s.status)
  const user = useAuth((s) => s.user)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function claim() {
    setBusy(true)
    setError('')
    try {
      router.replace(`/livreur/${encodeURIComponent((await v2Deliveries.claim(code)).id)}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Réessayez dans un instant.')
      setBusy(false)
    }
  }

  const next = encodeURIComponent(`/livraison/${encodeURIComponent(code)}`)

  return (
    <div className="container-page py-10 md:py-16">
      <div className="mx-auto max-w-2xl">
        <h1 className="font-sans text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">
          Un vendeur vous confie un colis
        </h1>
        <p className="mt-3 max-w-[60ch] leading-relaxed text-muted-foreground">
          Prenez la livraison pour voir l&apos;adresse, le numéro de l&apos;acheteur et le montant à
          encaisser.
        </p>

        <ul className="mt-6 divide-y divide-border border-y border-border text-sm leading-relaxed">
          <li className="py-3">
            À la remise, l&apos;acheteur vérifie le colis et vous donne un code à 6 chiffres. Vous le
            saisissez ici et la livraison est terminée.
          </li>
          <li className="py-3">
            Votre nom et votre numéro sont montrés au vendeur et à l&apos;acheteur, pour qu&apos;ils
            puissent vous appeler.
          </li>
          <li className="py-3">
            Votre paiement se règle directement avec le vendeur. Dounia Market ne prend rien dessus.
          </li>
        </ul>

        {error && (
          <p role="alert" className="mt-6 rounded-2xl bg-destructive/5 p-4 text-sm">
            {error}
          </p>
        )}

        <div className="mt-8">
          {status === 'authenticated' ? (
            <>
              <Button size="lg" onClick={claim} disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Prendre cette livraison
              </Button>
              <p className="mt-3 text-sm text-muted-foreground">
                Connecté en tant que {user?.display_name || user?.email || user?.phone}.
                {!user?.phone && (
                  <>
                    {' '}
                    Votre compte n&apos;a pas de numéro : donnez-le au vendeur pour qu&apos;il puisse
                    vous joindre.
                  </>
                )}
              </p>
            </>
          ) : status === 'guest' ? (
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href={`/auth/login?next=${next}`}>Se connecter</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href={`/auth/register?next=${next}`}>Créer un compte</Link>
              </Button>
            </div>
          ) : (
            <Skeleton className="h-11 w-56 rounded-xl" />
          )}
        </div>
      </div>
    </div>
  )
}
