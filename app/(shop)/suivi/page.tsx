'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { AlertCircle, ArrowRight, Loader2, Lock, Package, Search } from '@/components/icons'
import { v2Orders } from '@/lib/v2/client'
import { formatMinor } from '@/lib/v2/money'
import type { Order } from '@/lib/v2/types'
import { useAuth } from '@/stores/auth'
import { formatDateFr } from '@/components/shop/v2-labels'
import { OrderStatusBadge } from '@/components/shop/order-status-badge'
import { OrderTimeline } from '@/components/shop/order-timeline'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

function SuiviContent() {
  const searchParams = useSearchParams()
  const initialRef = searchParams.get('reference') || searchParams.get('ref') || ''
  const authStatus = useAuth((s) => s.status)

  const [reference, setReference] = useState(initialRef)
  const [state, setState] = useState<'idle' | 'loading' | 'found' | 'notfound' | 'error'>('idle')
  const [order, setOrder] = useState<Order | null>(null)

  const lookup = useCallback(async (raw: string) => {
    const query = raw.trim()
    if (!query) return
    setState('loading')
    setOrder(null)
    try {
      // Try direct UUID lookup first if applicable.
      if (/^[0-9a-f-]{36}$/i.test(query)) {
        const found = await v2Orders.get(query)
        setOrder(found)
        setState('found')
        return
      }
      const res = await v2Orders.list({ limit: 50, offset: 0 })
      const match = (res.orders ?? []).find(
        (o) =>
          o.reference.toLowerCase() === query.toLowerCase() ||
          o.id.toLowerCase() === query.toLowerCase(),
      )
      if (!match) {
        setState('notfound')
        return
      }
      setOrder(match)
      setState('found')
    } catch {
      setState('error')
    }
  }, [])

  useEffect(() => {
    const query = initialRef.trim()
    if (authStatus !== 'authenticated' || !query) return
    let active = true

    const run = /^[0-9a-f-]{36}$/i.test(query)
      ? v2Orders.get(query).then((found) => found ?? null)
      : v2Orders.list({ limit: 50, offset: 0 }).then(
          (res) =>
            (res.orders ?? []).find(
              (o) =>
                o.reference.toLowerCase() === query.toLowerCase() ||
                o.id.toLowerCase() === query.toLowerCase(),
            ) ?? null,
        )

    run
      .then((match) => {
        if (!active) return
        if (!match) {
          setOrder(null)
          setState('notfound')
          return
        }
        setOrder(match)
        setState('found')
      })
      .catch(() => {
        if (active) setState('error')
      })

    return () => {
      active = false
    }
  }, [authStatus, initialRef])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    await lookup(reference)
  }

  return (
    <div className="container-page py-10 md:py-14">
      <div className="mx-auto max-w-2xl">
        <header className="text-center">
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Suivre une commande
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Consultez l'avancement de vos colis, le statut du sequestre et vos confirmations de
            remise.
          </p>
        </header>

        {authStatus === 'guest' ? (
          <div className="mt-8 flex flex-col items-center rounded-2xl border border-border bg-card p-8 text-center shadow-soft">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Lock className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-lg font-semibold">
              Connectez-vous pour suivre vos commandes
            </h2>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Pour proteger vos informations personnelles et vos codes de remise, le suivi est
              accessible depuis votre compte.
            </p>
            <Button asChild className="mt-6">
              <Link
                href={`/auth/login?next=${encodeURIComponent(
                  initialRef ? `/suivi?reference=${encodeURIComponent(initialRef)}` : '/suivi',
                )}`}
              >
                Se connecter
              </Link>
            </Button>
          </div>
        ) : (
          <>
            <form
              onSubmit={handleSubmit}
              className="mt-8 rounded-2xl border border-border bg-card p-5 shadow-soft"
            >
              <Label htmlFor="tracking-ref" className="text-sm font-medium">
                Reference ou identifiant de commande
              </Label>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                <Input
                  id="tracking-ref"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Ex: DM-2026-0001"
                  autoComplete="off"
                  className="h-11"
                />
                <Button
                  type="submit"
                  disabled={state === 'loading' || !reference.trim()}
                  className="h-11 sm:px-6"
                >
                  {state === 'loading' ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Search className="h-4 w-4" aria-hidden="true" />
                  )}
                  Rechercher
                </Button>
              </div>
            </form>

            <div className="mt-6" aria-live="polite">
              {state === 'notfound' && (
                <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-5">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Commande introuvable</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Verifiez la reference saisie ou parcourez la liste de vos commandes.
                    </p>
                    <Button asChild variant="link" size="sm" className="mt-1 px-0">
                      <Link href="/compte/commandes">Voir mes commandes</Link>
                    </Button>
                  </div>
                </div>
              )}

              {state === 'error' && (
                <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-5">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Erreur de recherche</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Impossible de recuperer le statut pour le moment. Reessayez dans un instant.
                    </p>
                  </div>
                </div>
              )}

              {state === 'found' && order && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                          Reference
                        </p>
                        <p className="font-display text-lg font-bold">{order.reference}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDateFr(order.created_at, true)}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <OrderStatusBadge status={order.status} size="sm" />
                        <span className="font-display font-bold tabular-nums">
                          {formatMinor(order.total_minor, order.currency)}
                        </span>
                      </div>
                    </div>

                    {(order.suborders ?? []).map((sub, idx) => (
                      <div
                        key={sub.id}
                        className="mt-5 rounded-xl border border-border bg-secondary/25 p-4"
                      >
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                            <Package className="h-4 w-4 text-primary" aria-hidden="true" />
                            Colis #{idx + 1}
                            {sub.tracking_code ? ` (${sub.tracking_code})` : ''}
                          </span>
                          <OrderStatusBadge status={sub.status} kind="suborder" size="sm" />
                        </div>
                        <OrderTimeline
                          status={sub.status}
                          createdAt={sub.created_at}
                          deliveredAt={sub.delivered_at}
                          completedAt={sub.completed_at}
                        />
                      </div>
                    ))}

                    <div className="mt-5 flex justify-end">
                      <Button asChild size="sm">
                        <Link href={`/compte/commandes/${encodeURIComponent(order.id)}`}>
                          Ouvrir la commande
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default function SuiviPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-16 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" strokeWidth={1.75} aria-hidden="true" />
        </div>
      }
    >
      <SuiviContent />
    </Suspense>
  )
}
