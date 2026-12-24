'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ChevronRight } from '@/components/icons'
import { v2Deliveries } from '@/lib/v2/client'
import { formatMinor } from '@/lib/v2/money'
import type { Delivery } from '@/lib/v2/types'
import { useAuth } from '@/stores/auth'
import { DELIVERY_OVER_STATUSES, formatDateFr } from '@/components/shop/v2-labels'
import { OrderStatusBadge } from '@/components/shop/order-status-badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

export default function LivraisonsPage() {
  const authStatus = useAuth((s) => s.status)
  const [deliveries, setDeliveries] = useState<Delivery[] | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (authStatus !== 'authenticated') return
    let active = true
    v2Deliveries
      .list()
      .then((list) => active && setDeliveries(list))
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Réessayez dans un instant.')
      })
    return () => {
      active = false
    }
  }, [authStatus, attempt])

  const open = deliveries?.filter((d) => !DELIVERY_OVER_STATUSES.has(d.status)) ?? []
  const over = deliveries?.filter((d) => DELIVERY_OVER_STATUSES.has(d.status)) ?? []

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
        <h1 className="mt-3 font-sans text-3xl font-semibold tracking-[-0.025em]">Mes livraisons</h1>
        <p className="mt-2 text-sm text-muted-foreground">Les colis que des vendeurs vous ont confiés.</p>

        {error ? (
          <div className="mt-8 rounded-2xl border border-border p-6">
            <p className="font-semibold">Impossible de charger vos livraisons</p>
            <p className="mt-1 text-sm text-muted-foreground">{error}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setError('')
                setAttempt((n) => n + 1)
              }}
            >
              Réessayer
            </Button>
          </div>
        ) : !deliveries ? (
          <div className="mt-8 space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
        ) : deliveries.length === 0 ? (
          <div className="mt-8 border-t border-border pt-6">
            <p className="font-semibold">Aucune livraison pour le moment</p>
            <p className="mt-1 max-w-[60ch] text-sm leading-relaxed text-muted-foreground">
              Quand un vendeur vous confie un colis, il vous envoie un lien. Ouvrez-le, prenez la
              livraison, et elle apparaît ici avec l&apos;adresse et le montant à encaisser.
            </p>
          </div>
        ) : (
          <>
            {open.length > 0 && <DeliveryList title="À livrer" deliveries={open} />}
            {over.length > 0 && <DeliveryList title="Terminées" deliveries={over} />}
          </>
        )}
      </div>
    </div>
  )
}

function DeliveryList({ title, deliveries }: { title: string; deliveries: Delivery[] }) {
  return (
    <section className="mt-8">
      <h2 className="font-sans text-lg font-semibold tracking-[-0.015em]">{title}</h2>
      <ul className="mt-3 space-y-3">
        {deliveries.map((d) => (
          <li key={d.id}>
            <Link
              href={`/livreur/${encodeURIComponent(d.id)}`}
              className="group flex items-center justify-between gap-4 rounded-2xl bg-[#F6F7F5] p-5 transition-colors hover:bg-[#EEF0EC] dark:bg-secondary/60 dark:hover:bg-secondary"
            >
              <div className="min-w-0">
                <p className="font-semibold">{d.store_name}</p>
                {d.city && <p className="text-sm text-muted-foreground">Vers {d.city}</p>}
                <p className="mt-1 text-xs text-muted-foreground">
                  <span className="font-mono">{d.order_reference}</span>, {formatDateFr(d.completed_at ?? d.claimed_at)}
                </p>
                <OrderStatusBadge status={d.status} kind="suborder" size="sm" className="mt-2" />
              </div>
              <div className="flex shrink-0 items-center gap-3">
                {d.collect_minor > 0 && d.status !== 'cancelled' && (
                  <span className="text-right">
                    <span className="block font-mono font-semibold tabular-nums">
                      {formatMinor(d.collect_minor, d.currency)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {d.status === 'completed' ? 'encaissés' : 'à encaisser'}
                    </span>
                  </span>
                )}
                <ChevronRight
                  className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
