'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { Loader2 } from '@/components/icons'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDateFr } from '@/components/shop/v2-labels'
import { v2Account, v2Auth, V2ApiError } from '@/lib/v2/client'
import { formatMinor } from '@/lib/v2/money'
import type { AccountDeletionStatus, DeletionBlocker } from '@/lib/v2/types'

function describe(b: DeletionBlocker): { text: string; href?: string; action?: string } {
  const n = b.count ?? 0
  const amount = formatMinor(b.amount_minor ?? 0, b.currency)
  switch (b.code) {
    case 'admin_account':
      return { text: "Un compte d'administration ne se supprime pas ici." }
    case 'purchases_in_progress':
      return {
        text: n > 1 ? `${n} achats sont en cours.` : 'Un achat est en cours.',
        href: '/compte/commandes',
        action: 'Voir mes achats',
      }
    case 'sales_in_progress':
      return {
        text: n > 1 ? `${n} ventes sont en cours.` : 'Une vente est en cours.',
        href: '/vendeur/commandes',
        action: 'Voir mes ventes',
      }
    case 'returns_in_progress':
      return { text: n > 1 ? `${n} retours sont en cours.` : 'Un retour est en cours.' }
    case 'sales_still_returnable':
      return { text: `Un acheteur peut encore demander un retour ou contester votre refus jusqu'au ${formatDateFr(b.until, true)}.` }
    case 'refunds_due':
      return { text: 'Un remboursement doit encore vous être versé.' }
    case 'deliveries_in_progress':
      return {
        text: n > 1 ? `Vous avez ${n} colis à livrer.` : 'Vous avez un colis à livrer.',
        href: '/livreur',
        action: 'Voir mes livraisons',
      }
    case 'withdrawals_in_progress':
      return { text: "Un retrait d'argent est en cours.", href: '/vendeur/finances', action: 'Voir mes retraits' }
    case 'balance_to_withdraw':
      return { text: `Il vous reste ${amount} à retirer.`, href: '/vendeur/finances', action: "Retirer l'argent" }
    case 'commission_to_pay':
      return { text: `Vous devez encore ${amount} de commission.`, href: '/contact', action: 'Nous écrire' }
    default:
      return { text: 'Une opération est en cours sur votre compte.', href: '/contact', action: 'Nous écrire' }
  }
}

export function DeleteAccount() {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<AccountDeletionStatus | null>(null)
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const asked = useRef(0)

  async function check() {
    const mine = ++asked.current
    setStatus(null)
    setError(null)
    try {
      const res = await v2Account.deletionStatus()
      if (mine === asked.current) setStatus(res)
    } catch (err) {
      if (mine === asked.current) setError(err instanceof Error ? err.message : 'Vérification impossible. Réessayez.')
    }
  }

  function change(next: boolean) {
    if (busy) return
    if (done) {
      window.location.assign('/')
      return
    }
    setOpen(next)
    setPassword('')
    if (next) void check()
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await v2Account.delete(password || undefined)
    } catch (err) {
      setBusy(false)
      if (err instanceof V2ApiError && err.status === 409) {
        await check()
        return
      }
      const forbidden = err instanceof V2ApiError && err.status === 403
      setError(
        forbidden
          ? password
            ? 'Ce mot de passe est incorrect.'
            : 'Saisissez votre mot de passe, ou reconnectez-vous avec un code.'
          : err instanceof Error
            ? err.message
            : "Le compte n'a pas pu être supprimé.",
      )
      return
    }
    // The account is gone. This only removes the cookie from the browser, and may fail without harm.
    await v2Auth.logout().catch(() => undefined)
    setBusy(false)
    setDone(true)
  }

  return (
    <section id="supprimer" className="scroll-mt-24 rounded-2xl border border-border bg-card p-6">
      <h2 id="delete-title" className="font-sans text-lg font-semibold">
        Supprimer mon compte
      </h2>
      <div className="mt-0.5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-[46ch] text-sm text-muted-foreground">
          Vos informations, vos annonces et vos photos sont effacées pour toujours.{' '}
          <Link href="/supprimer-compte" className="font-medium text-foreground underline underline-offset-4">
            Ce qui est gardé
          </Link>
        </p>
        <Button
          type="button"
          variant="outline"
          className="shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => change(true)}
          aria-describedby="delete-title"
        >
          Supprimer
        </Button>
      </div>

      <Dialog open={open} onOpenChange={change}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          {done ? (
            <>
              <DialogHeader className="text-left">
                <DialogTitle className="leading-snug">Votre compte est supprimé</DialogTitle>
                <DialogDescription>
                  Vous êtes déconnecté de tous vos appareils. Merci d&apos;avoir utilisé Dounia Market.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button type="button" onClick={() => change(false)}>
                  Retour à l&apos;accueil
                </Button>
              </DialogFooter>
            </>
          ) : status?.can_delete ? (
            <form onSubmit={submit} className="grid gap-5">
              <DialogHeader className="text-left">
                <DialogTitle className="leading-snug">Supprimer votre compte ?</DialogTitle>
                <DialogDescription>
                  Il n&apos;y a pas de retour en arrière. Vos achats passés ne pourront plus être rendus et vos annonces
                  disparaîtront du site.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-1.5">
                <Label htmlFor="delete-password">Votre mot de passe</Label>
                <Input
                  id="delete-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'delete-error' : undefined}
                  onChange={(e) => setPassword(e.target.value)}
                />
                {error && (
                  <p id="delete-error" role="alert" className="text-sm font-medium text-destructive">
                    {error}
                  </p>
                )}
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => change(false)} disabled={busy}>
                  Garder mon compte
                </Button>
                <Button type="submit" variant="destructive" disabled={busy}>
                  {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  Supprimer pour toujours
                </Button>
              </DialogFooter>
            </form>
          ) : (
            <>
              <DialogHeader className="text-left">
                <DialogTitle className="leading-snug">
                  {status ? 'Pas encore possible' : 'Supprimer votre compte ?'}
                </DialogTitle>
                <DialogDescription>
                  {status
                    ? 'Voici ce qui empêche la suppression pour le moment.'
                    : 'Nous vérifions que rien n’est en cours.'}
                </DialogDescription>
              </DialogHeader>
              {error ? (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {error}
                </p>
              ) : status ? (
                <ul className="divide-y divide-border border-y border-border">
                  {status.blockers.map((b) => {
                    const { text, href, action } = describe(b)
                    return (
                      <li key={`${b.code}-${b.currency ?? ''}`} className="py-3 text-sm">
                        {text}
                        {href && (
                          <Link
                            href={href}
                            className="mt-1 block w-fit font-medium text-foreground underline underline-offset-4"
                          >
                            {action}
                          </Link>
                        )}
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <div className="space-y-2" aria-hidden="true">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-5 w-1/2" />
                </div>
              )}
              <DialogFooter>
                {error && (
                  <Button type="button" onClick={() => void check()}>
                    Réessayer
                  </Button>
                )}
                <Button type="button" variant="outline" onClick={() => change(false)}>
                  Fermer
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
