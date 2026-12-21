'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ChevronRight, Package } from '@/components/icons'
import { v2Orders } from '@/lib/v2/client'
import { formatMinor } from '@/lib/v2/money'
import type { Order } from '@/lib/v2/types'
import { useAuth } from '@/stores/auth'
import { formatDateFr } from '@/components/shop/v2-labels'
import { OrderStatusBadge } from '@/components/shop/order-status-badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

export default function CommandesPage() {
  const authStatus = useAuth((s) => s.status)
  const [orders, setOrders] = useState<Order[]>([])
  const [fetchState, setFetchState] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    if (authStatus !== 'authenticated') return
    let active = true
    v2Orders
      .list({ limit: 50, offset: 0 })
      .then((res) => {
        if (!active) return
        setOrders(res.orders ?? [])
        setFetchState('ready')
      })
      .catch(() => {
        if (active) setFetchState('error')
      })
    return () => {
      active = false
    }
  }, [authStatus])

  const state =
    authStatus === 'idle' || authStatus === 'loading'
      ? 'loading'
      : authStatus !== 'authenticated'
        ? 'error'
        : fetchState

  return (
    <div className="container-page py-10 md:py-14">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/compte"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          Mon compte
        </Link>
        <h1 className="mt-3 font-sans text-3xl font-semibold tracking-[-0.025em]">Mes commandes</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Historique, suivi de remise, confirmation PIN et avis vérifiés.
        </p>

        {state === 'loading' ? (
          <div className="mt-8 space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
        ) : state === 'error' ? (
          <div className="mt-8 rounded-2xl border border-border bg-card p-6 text-center">
            <p className="font-semibold">Impossible de charger vos commandes</p>
            <p className="mt-1 text-sm text-muted-foreground">Réessayez dans un instant.</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="mt-8 flex flex-col items-center justify-center rounded-2xl bg-[#F6F7F5] px-6 py-16 text-center dark:bg-secondary/40">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-card text-secondary-foreground">
              <Package className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-4 font-sans text-lg font-semibold">Aucune commande</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Vous n'avez pas encore passé de commande. Découvrez nos annonces.
            </p>
            <Button asChild className="mt-6">
              <Link href="/catalogue">Voir le catalogue</Link>
            </Button>
          </div>
        ) : (
          <ul className="mt-8 space-y-4">
            {orders.map((o) => {
              const subCount = o.suborders?.length ?? 0
              return (
                <li key={o.id}>
                  <Link
                    href={`/compte/commandes/${encodeURIComponent(o.id)}`}
                    className="group flex items-center justify-between gap-4 rounded-2xl bg-[#F6F7F5] p-5 transition-colors hover:bg-[#EEF0EC] dark:bg-secondary/60 dark:hover:bg-secondary"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-sm font-semibold">Commande {o.reference}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatDateFr(o.created_at, true)}
                        {subCount > 0 ? ` - ${subCount} sous-commande${subCount > 1 ? 's' : ''}` : ''}
                      </p>
                      <OrderStatusBadge status={o.status} size="sm" className="mt-2" />
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="font-display font-bold tabular-nums">
                        {formatMinor(o.total_minor, o.currency)}
                      </span>
                      <ChevronRight
                        className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
